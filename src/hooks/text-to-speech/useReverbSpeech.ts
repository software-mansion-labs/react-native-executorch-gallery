import { useCallback, useRef } from 'react';
import { createReverbTextToSpeech, useResourceDownload } from 'react-native-executorch';

import { useSpeechPlayback } from '@/hooks/text-to-speech/useSpeechPlayback';
import { useVoiceSample } from '@/hooks/text-to-speech/useVoiceSample';
import { useModelControls } from '@/hooks/useModelControls';
import { useTaskState } from '@/hooks/useTaskState';
import { REVERB, WHISPER } from '@/lib/reverb';

const sources = [
  ...Object.values(REVERB.modelPaths),
  WHISPER.modelPath,
  WHISPER.vadModel.modelPath,
];

/**
 * Provides the Reverb text composer, sample controls and playback for one screen.
 * Loads synthesis only when requested and releases it after each stream so
 * recording a new voice never needs a second resident Reverb pipeline.
 */
export function useReverbSpeech() {
  const model = useModelControls(sources, { name: 'Reverb · Whisper Tiny · English' });
  const { resource, downloadProgress, downloadError } = useResourceDownload(REVERB, {
    preventLoad: !model.loaded,
  });
  const whisper = useResourceDownload(WHISPER, { preventLoad: !model.loaded });
  const ready = !!resource && !!whisper.resource;
  const status = {
    isReady: ready,
    resource: ready,
    downloadProgress: (downloadProgress + whisper.downloadProgress) / 2,
    error: downloadError ?? whisper.downloadError,
  };
  const [input, setInput] = useTaskState('', model.revision);
  const [error, setError] = useTaskState<string | null>(null, model.revision);
  const sample = useVoiceSample(resource, whisper.resource, model.revision);
  const cancel = useRef<(() => void) | null>(null);
  const stop = useCallback(() => cancel.current?.(), []);
  const playback = useSpeechPlayback(stop, model.revision);
  const busy = sample.busy || playback.busy;

  const run = async (replay = false) => {
    const text = replay ? playback.text : input;
    const config = resource;
    const voice = sample.voice;
    if (
      !voice ||
      !config ||
      !model.prepared ||
      model.deleting ||
      busy ||
      !text.trim() ||
      cancel.current
    )
      return;
    setError(null);
    if (!replay) setInput('');
    const request = new AbortController();
    cancel.current = () => request.abort();
    const synthesize = async function* () {
      const speaker = await createReverbTextToSpeech(config);
      try {
        if (request.signal.aborted) return;
        cancel.current = speaker.synthesizeStop;
        yield* speaker.synthesize(text, { voice, language: 'en', maxChunkDuration: 5 });
      } finally {
        cancel.current = null;
        speaker.dispose();
      }
    };
    try {
      await playback.play(text, synthesize());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      cancel.current = null;
    }
  };
  return { model, status, error, input, setInput, playback, busy, sample, run };
}
