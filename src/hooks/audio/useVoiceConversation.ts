import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useSharedValue, withTiming } from 'react-native-reanimated';
import {
  FSMN_VAD_SAMPLE_RATE_HZ as RATE,
  models,
  REVERB_SAMPLE_RATE,
  type ReverbVoice,
  useLLMChatSession,
  useSpeechToText,
  useTextToSpeech,
  useVoiceActivityDetector,
} from 'react-native-executorch';

import { useAudioRecorder } from '@/hooks/audio/useAudioRecorder';
import { useSpeechLevel } from '@/hooks/speech-to-text/useSpeechLevel';
import { useSpeechPlayback } from '@/hooks/text-to-speech/useSpeechPlayback';
import { useModelControls } from '@/hooks/useModelControls';
import { useTaskState } from '@/hooks/useTaskState';
import { CHAT_GENERATION, splitLfmResponse } from '@/lib/chat/chat-tools';
import { createVoiceTurn } from '@/lib/voice-turn';

const whisper = models.speechToText.WHISPER.EN.TINY.DEFAULT;
const chat = models.llm.LFM3_1_7B.DEFAULT;
const reverb = models.textToSpeech.REVERB.DEFAULT;
const sources = [
  whisper.modelPath,
  whisper.vadModel.modelPath,
  chat.modelPath,
  ...Object.values(reverb.modelPaths),
];
type Phase = 'idle' | 'listening' | 'thinking' | 'speaking' | 'stopping';

// Whisper and VAD share 16 kHz PCM. Only a voice reference needs Reverb's 24 kHz.
function voiceReference(audio: Float32Array) {
  const output = new Float32Array(Math.floor((audio.length * REVERB_SAMPLE_RATE) / RATE));
  for (let i = 0; i < output.length; i++) {
    const position = (i * RATE) / REVERB_SAMPLE_RATE;
    const index = Math.floor(position);
    output[i] =
      audio[index] + (position - index) * ((audio[index + 1] ?? audio[index]) - audio[index]);
  }
  return output;
}

/**
 * Coordinates hands-free English turns with the gallery's local models.
 * Returns shared setup state, microphone level, voice preference and session controls.
 * A session owns its chat history and optional voice sample until stopped or backgrounded.
 */
export function useVoiceConversation() {
  const model = useModelControls(sources, { name: 'Whisper · LFM3 · Reverb' });
  const options = { preventLoad: !model.loaded };
  const vad = useVoiceActivityDetector(whisper.vadModel, options);
  const stt = useSpeechToText(whisper, options);
  const llm = useLLMChatSession(chat, {
    ...options,
    initialMessages: [
      {
        role: 'system',
        content:
          'You are a voice assistant. Reply in one or two short sentences of spoken English. Use plain text without markdown or emoji. Keep reasoning brief.',
      },
    ],
    generationConfig: { ...CHAT_GENERATION, enableThinking: true },
  });
  const tts = useTextToSpeech(reverb, options);
  const tasks = [vad, stt, llm, tts];
  const status = {
    isReady: tasks.every((task) => task.isReady),
    resource: tasks.every((task) => !!task.resource),
    error: tasks.find((task) => task.error)?.error,
    downloadProgress: tasks.reduce((sum, task) => sum + task.downloadProgress, 0) / tasks.length,
  };
  const [phase, setPhase] = useState<Phase>('idle');
  const [canSend, setCanSend] = useState(false);
  const [matchVoice, setMatchVoice] = useTaskState(false, model.revision);
  const [error, setError] = useTaskState<string | null>(null, model.revision);
  const session = useRef<AbortController | null>(null);
  const finish = useRef<((send: boolean) => void) | null>(null);
  const { startRecording, stopRecording, isRecording } = useAudioRecorder(
    () => finish.current?.(false),
    setError
  );

  const playback = useSpeechPlayback(tts.synthesizeStop, model.revision);

  const { level, updateLevel } = useSpeechLevel(isRecording || playback.playing);
  const bands = useSharedValue<number[]>(Array(16).fill(0));
  const visualize = (samples: Float32Array) => {
    updateLevel(samples);
    const step = Math.max(1, Math.floor(samples.length / 16));
    const values = Array.from({ length: 16 }, (_, index) => {
      let sum = 0;
      const start = index * step;
      for (let i = start; i < Math.min(start + step, samples.length); i++)
        sum += samples[i] * samples[i];
      return Math.min(1, Math.sqrt(sum / step) * 6);
    });
    bands.set(withTiming(values, { duration: 100 }));
  };
  const { stop: stopPlayback } = playback;
  const { stop: stopChat } = llm;
  const { transcribeStop } = stt;

  const stop = useCallback(() => {
    if (!session.current || session.current.signal.aborted) return;
    session.current.abort();
    setPhase('stopping');
    transcribeStop?.();
    stopChat?.();
    stopPlayback();
    void stopRecording();
  }, [stopChat, stopPlayback, stopRecording, transcribeStop]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') stop();
    });
    return () => {
      subscription.remove();
      stop();
    };
  }, [stop]);

  const listen = async () => {
    vad.resetStream?.();
    setPhase('listening');
    const turn = createVoiceTurn(RATE);
    const ended = new Promise<boolean>((resolve) => {
      finish.current = resolve;
    });
    try {
      await startRecording(
        RATE,
        (samples) => {
          visualize(samples);
          const event = vad.detectVoiceOnStream!(samples, { detectionMargin: 700 });
          if (event === 'speechStart') setCanSend(true);
          if (turn.append(samples, event)) finish.current?.(true);
        },
        RATE / 10
      );
      if (await ended) {
        setPhase('thinking');
        return turn.audio();
      }
    } finally {
      finish.current = null;
      setCanSend(false);
      await stopRecording();
    }
  };

  const start = async () => {
    if (session.current || !model.prepared || model.deleting || !status.isReady) return;
    session.current = new AbortController();
    const { signal } = session.current;
    setError(null);
    let voice: ReverbVoice | undefined;
    try {
      llm.reset?.();
      while (!signal.aborted) {
        const audio = await listen();
        if (!audio || signal.aborted) break;
        const transcript = await stt.transcribe!(audio, { language: 'en' });
        if (signal.aborted) break;
        const question = transcript.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim();
        if (!/[a-z0-9]/i.test(question)) continue;
        if (matchVoice && !voice && audio.length >= RATE * 2 && audio.length <= RATE * 20) {
          voice = await tts.encodeVoice!(voiceReference(audio), question, 'en');
          if (signal.aborted) break;
        }
        const result = await llm.sendMessage!(question);
        if (signal.aborted || result.finishReason === 'cancelled') break;
        const reply = result.messages.at(-1);
        const answer =
          reply?.role === 'assistant' && typeof reply.content === 'string'
            ? splitLfmResponse(reply.content)
                .answer.replace(/[*_#`~]/g, '')
                .trim()
            : '';
        if (!answer) throw new Error('No spoken answer was generated. Try asking again.');
        const chunks = tts.synthesize!(answer, {
          language: 'en',
          voice: voice ?? 'en_male_narrator_1',
          sampling: { steps: 6 },
        });
        await playback.play(answer, chunks, visualize);
      }
    } catch (cause) {
      if (!signal.aborted) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      session.current = null;
      setPhase('idle');
    }
  };

  return {
    model,
    status,
    error,
    level,
    bands,
    phase: playback.playing ? ('speaking' as const) : phase,
    matchVoice,
    setMatchVoice,
    canSend,
    send: () => finish.current?.(true),
    start,
    stop,
  };
}
