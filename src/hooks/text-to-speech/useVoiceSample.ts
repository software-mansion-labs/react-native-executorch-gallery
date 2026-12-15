import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { REVERB_SAMPLE_RATE as RATE, type ReverbVoice } from 'react-native-executorch';

import { MicrophonePermissionError, useAudioRecorder } from '@/hooks/audio/useAudioRecorder';
import { useSpeechLevel } from '@/hooks/speech-to-text/useSpeechLevel';
import { useTaskState } from '@/hooks/useTaskState';
import { encodeVoice, transcribeSample, type REVERB, type WHISPER } from '@/lib/reverb';

const LIMIT = 10 * RATE;

/**
 * Records a short English sample and uses its Whisper transcript to learn a voice.
 * Takes the two downloaded models and their revision. Returns the session voice,
 * recording controls and processing phase. Cancelling a retake preserves the previous voice.
 */
export function useVoiceSample(
  resource: typeof REVERB | undefined,
  whisper: typeof WHISPER | undefined,
  revision: number
) {
  const [voice, setVoice] = useTaskState<ReverbVoice | undefined>(undefined, revision);
  const [retaking, setRetaking] = useTaskState(false, revision);
  const [phase, setPhase] = useState<'transcribing' | 'learning' | null>(null);
  const [hint, setHint] = useTaskState<string | null>(null, revision);
  const request = useRef<AbortController | null>(null);
  const recording = useRef<{ audio: Float32Array; length: number } | null>(null);
  const { startRecording, stopRecording, isRecording, starting } = useAudioRecorder(
    () => {
      recording.current = null;
    },
    () => setHint('Tap the mic to try again')
  );
  const { level, updateLevel } = useSpeechLevel(isRecording);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'background') {
        request.current?.abort();
        void stopRecording();
      }
    });
    return () => {
      subscription.remove();
      request.current?.abort();
    };
  }, [stopRecording]);

  const close = () => {
    request.current?.abort();
    void stopRecording();
    setRetaking(false);
  };

  const finish = async () => {
    const sample = recording.current;
    if (!sample || !resource || !whisper || request.current) return;
    const pending = new AbortController();
    request.current = pending;
    setPhase('transcribing');
    try {
      await stopRecording();
      if (pending.signal.aborted) return;
      const audio = sample.audio.slice(0, sample.length);
      if (audio.length < RATE * 3) {
        setHint('Speak for at least 3 seconds');
        return;
      }
      const transcript = await transcribeSample(whisper, audio, pending.signal);
      if (pending.signal.aborted) return;
      if (!/[a-z0-9]/i.test(transcript)) {
        setHint('Try speaking closer to the mic');
        return;
      }
      setPhase('learning');
      const result = await encodeVoice(resource, audio, transcript, pending.signal);
      if (!result || pending.signal.aborted) return;
      setVoice(result);
      setRetaking(false);
    } catch {
      if (!pending.signal.aborted) setHint('Try recording your voice again');
    } finally {
      request.current = null;
      setPhase(null);
    }
  };

  const record = async () => {
    if (!resource || !whisper || recording.current || request.current) return;
    setHint(null);
    const sample = { audio: new Float32Array(LIMIT), length: 0 };
    recording.current = sample;
    try {
      await startRecording(
        RATE,
        (samples) => {
          updateLevel(samples);
          const part = samples.subarray(0, LIMIT - sample.length);
          sample.audio.set(part, sample.length);
          sample.length += part.length;
          if (sample.length === LIMIT) void finish();
        },
        RATE / 10
      );
    } catch (cause) {
      setHint(
        cause instanceof MicrophonePermissionError
          ? 'Allow mic access in Settings'
          : 'Tap the mic to try again'
      );
    }
  };
  const open = () => {
    setHint(null);
    setRetaking(true);
  };
  const remove = () => {
    setHint(null);
    setVoice(undefined);
    close();
  };
  return {
    voice,
    visible: !voice || retaking,
    busy: starting || isRecording || !!phase,
    phase,
    hint,
    level,
    isRecording,
    starting,
    open,
    close,
    record,
    finish,
    remove,
  };
}
