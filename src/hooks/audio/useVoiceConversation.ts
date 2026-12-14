import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  FSMN_VAD_SAMPLE_RATE_HZ as RATE,
  models,
  REVERB_SAMPLE_RATE,
  type ReverbVoice,
  createLLMChatSession,
  createReverbTextToSpeech,
  type LLMChatSession,
  type ReverbTextToSpeech,
  type ReverbDefaultVoiceName,
  useResourceDownload,
  useSpeechToText,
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
const chat = models.llm.LFM2_5_VL_450M.DEFAULT;
// The Core ML voice encoder can crash inside BNNS while learning a voice on iOS.
const reverb = models.textToSpeech.REVERB.XNNPACK_8DA8W;
const sources = [
  whisper.modelPath,
  whisper.vadModel.modelPath,
  chat.modelPath,
  ...Object.values(reverb.modelPaths),
];
type Phase =
  'idle' | 'listening' | 'transcribing' | 'cloning' | 'thinking' | 'speaking' | 'stopping';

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
  const model = useModelControls(sources, { name: 'Whisper · LFM2.5 VL 450M · Reverb' });
  const options = { preventLoad: !model.loaded };
  const vad = useVoiceActivityDetector(whisper.vadModel, options);
  const stt = useSpeechToText(whisper, options);
  const language = useResourceDownload(chat, options);
  const speech = useResourceDownload(reverb, options);
  const tasks = [vad, stt, language, speech];
  const status = {
    isReady: vad.isReady && stt.isReady && !!language.resource && !!speech.resource,
    resource: tasks.every((task) => !!task.resource),
    error: vad.error ?? stt.error ?? language.downloadError ?? speech.downloadError,
    downloadProgress: tasks.reduce((sum, task) => sum + task.downloadProgress, 0) / tasks.length,
  };
  const [phase, setPhase] = useState<Phase>('idle');
  const [needsVoice, setNeedsVoice] = useState(false);
  const [canSend, setCanSend] = useState(false);
  const [matchVoice, setMatchVoice] = useTaskState(false, model.revision);
  const [error, setError] = useTaskState<string | null>(null, model.revision);
  const session = useRef<AbortController | null>(null);
  const finish = useRef<((send: boolean) => void) | null>(null);
  const { startRecording, stopRecording, isRecording } = useAudioRecorder(
    () => finish.current?.(false),
    setError
  );

  const llm = useRef<LLMChatSession | null>(null);
  const speaker = useRef<ReverbTextToSpeech<ReverbDefaultVoiceName> | null>(null);
  const stopSpeech = useCallback(() => speaker.current?.synthesizeStop(), []);
  const playback = useSpeechPlayback(stopSpeech, model.revision);

  const { level, updateLevel } = useSpeechLevel(isRecording || playback.playing);
  const { stop: stopPlayback } = playback;
  const { transcribeStop } = stt;

  const stop = useCallback(() => {
    if (!session.current || session.current.signal.aborted) return;
    session.current.abort();
    setPhase('stopping');
    transcribeStop?.();
    llm.current?.stop();
    stopPlayback();
    void stopRecording();
  }, [stopPlayback, stopRecording, transcribeStop]);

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
          updateLevel(samples);
          const event = vad.detectVoiceOnStream!(samples, { detectionMargin: 700 });
          if (event === 'speechStart') setCanSend(true);
          if (turn.append(samples, event)) finish.current?.(true);
        },
        RATE / 10
      );
      if (await ended) {
        setPhase('transcribing');
        return turn.audio();
      }
    } finally {
      finish.current = null;
      setCanSend(false);
      await stopRecording();
    }
  };

  const transcribe = async (samples: Float32Array) => {
    const text = await stt.transcribe!(samples, { language: 'en' });
    return text.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim();
  };

  const start = async () => {
    if (session.current || !model.prepared || model.deleting || !status.isReady) return;
    if (!language.resource || !speech.resource) return;
    session.current = new AbortController();
    const { signal } = session.current;
    setError(null);
    let voice: ReverbVoice | undefined;
    try {
      while (!signal.aborted) {
        setNeedsVoice(matchVoice && !voice);
        const audio = await listen();
        if (!audio || signal.aborted) break;
        const question = await transcribe(audio);
        if (signal.aborted) break;
        if (!/[a-z0-9]/i.test(question)) continue;
        if (matchVoice && !voice) {
          if (audio.length < RATE * 2) {
            setError('Say a little more so I can learn your voice.');
            continue;
          }
          // The reference transcript must cover exactly the clip sent to Reverb.
          const reference = audio.subarray(0, RATE * 6);
          const words = reference.length === audio.length ? question : await transcribe(reference);
          if (signal.aborted) break;
          if (!words) continue;
          setError(null);
          setPhase('cloning');
          // Reverb retains its encoder until disposal. Keep only the voice codes
          // when moving on to chat and synthesis.
          const encoder = await createReverbTextToSpeech(speech.resource);
          try {
            if (signal.aborted) break;
            voice = await encoder.encodeVoice(voiceReference(reference), words, 'en');
          } finally {
            encoder.dispose();
          }
          if (signal.aborted) break;
        }
        setPhase('thinking');
        llm.current ??= await createLLMChatSession(language.resource, {
          initialMessages: [
            {
              role: 'system',
              content:
                'You are a voice assistant. Reply in one or two short sentences of spoken English. Use plain text without markdown or emoji.',
            },
          ],
          generationConfig: { ...CHAT_GENERATION, enableThinking: false, maxNewTokens: 96 },
        });
        if (signal.aborted) break;
        const result = await llm.current.sendMessage(question);
        if (signal.aborted || result.finishReason === 'cancelled') break;
        const reply = result.messages.at(-1);
        const answer =
          reply?.role === 'assistant' && typeof reply.content === 'string'
            ? splitLfmResponse(reply.content, false)
                .answer.replace(/[*_#`~]/g, '')
                .trim()
            : '';
        if (!answer) throw new Error('No spoken answer was generated. Try asking again.');
        speaker.current ??= await createReverbTextToSpeech(speech.resource);
        if (signal.aborted) break;
        const chunks = speaker.current.synthesize(answer, {
          maxChunkDuration: 5,
          language: 'en',
          voice: voice ?? 'en_male_narrator_1',
          sampling: { steps: 6 },
        });
        await playback.play(answer, chunks, updateLevel);
      }
    } catch (cause) {
      if (!signal.aborted) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      speaker.current?.dispose();
      speaker.current = null;
      llm.current?.dispose();
      llm.current = null;
      session.current = null;
      setPhase('idle');
    }
  };

  return {
    model,
    status,
    error,
    level,
    phase: playback.playing ? ('speaking' as const) : phase,
    matchVoice,
    setMatchVoice,
    needsVoice,
    canSend,
    send: () => finish.current?.(true),
    start,
    stop,
  };
}
