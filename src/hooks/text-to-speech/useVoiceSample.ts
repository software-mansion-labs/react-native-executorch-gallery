import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { REVERB_SAMPLE_RATE as RATE, type ReverbVoice } from 'react-native-executorch';

import { useAudioRecorder } from '@/hooks/audio/useAudioRecorder';
import { useSpeechLevel } from '@/hooks/speech-to-text/useSpeechLevel';
import { useTaskState } from '@/hooks/useTaskState';
import { encodeVoice, type REVERB } from '@/lib/reverb';

export const SAMPLE_TEXT =
  'On the way home, I heard music coming from the park. I stopped to listen for a while.';
export const SAMPLE_SECONDS = 10;
const LIMIT = SAMPLE_SECONDS * RATE;

/**
 * Records the displayed phrase at Reverb's native rate and keeps a voice for this visit.
 * Takes the downloaded model and its revision. Returns the voice, recording
 * controls and countdown. Cancelling a retake preserves the previous voice.
 */
export function useVoiceSample(resource: typeof REVERB | undefined, revision: number) {
  const [voice, setVoice] = useTaskState<ReverbVoice | undefined>(undefined, revision);
  const [retaking, setRetaking] = useTaskState(false, revision);
  const [remaining, setRemaining] = useState(SAMPLE_SECONDS);
  const [learning, setLearning] = useState(false);
  const [error, setError] = useTaskState<string | null>(null, revision);
  const request = useRef<AbortController | null>(null);
  const recording = useRef<{ audio: Float32Array; length: number } | null>(null);
  const { startRecording, stopRecording, isRecording, starting } = useAudioRecorder(() => {
    recording.current = null;
  }, setError);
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
    if (!sample || !resource || request.current) return;
    const pending = new AbortController();
    request.current = pending;
    setLearning(true);
    try {
      await stopRecording();
      if (pending.signal.aborted) return;
      const audio = sample.audio.slice(0, sample.length);
      if (audio.length < RATE * 3 || !audio.some((value) => Math.abs(value) > 0.01)) {
        setError('Try again and read both sentences aloud.');
        return;
      }
      const result = await encodeVoice(resource, audio, SAMPLE_TEXT, pending.signal);
      if (!result || pending.signal.aborted) return;
      setVoice(result);
      setRetaking(false);
    } catch (cause) {
      if (!pending.signal.aborted) setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      request.current = null;
      setLearning(false);
    }
  };

  const record = async () => {
    if (!resource || recording.current || request.current) return;
    setError(null);
    setRemaining(SAMPLE_SECONDS);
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
          setRemaining(Math.ceil((LIMIT - sample.length) / RATE));
          if (sample.length === LIMIT) void finish();
        },
        RATE / 10
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  const open = () => {
    setError(null);
    setRetaking(true);
  };
  const remove = () => {
    setVoice(undefined);
    close();
  };
  return {
    voice,
    visible: !voice || retaking,
    busy: starting || isRecording || learning,
    learning,
    error,
    level,
    isRecording,
    starting,
    open,
    close,
    remaining,
    record,
    finish,
    remove,
  };
}
