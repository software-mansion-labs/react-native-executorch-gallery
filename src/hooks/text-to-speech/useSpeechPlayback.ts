import { useCallback, useEffect, useRef, useState } from 'react';
import { AudioContext, type AudioBufferQueueSourceNode } from 'react-native-audio-api';
import {
  KOKORO_SAMPLE_RATE,
  type KokoroTtsChunk,
  type ReverbTtsChunk,
  type KokoroTtsWord,
} from 'react-native-executorch';

import { useTaskState } from '@/hooks/useTaskState';

type Playback = {
  cancelled: boolean;
  source?: AudioBufferQueueSourceNode;
  finish: () => void;
};

type SpeechChunk = KokoroTtsChunk | ReverbTtsChunk;

type RecordedSpeech = { text: string; chunks: readonly KokoroTtsChunk[] };
type OnSamples = (samples: Float32Array) => void;

// Audio API 1.0.1 can exhaust its event queue after creating several contexts.
// Reuse the context across playbacks and screen visits; each playback owns its source.
let playbackContext: AudioContext | undefined;
let activePlayback: Playback | null = null;

function releaseSource(playback: Playback) {
  const { source } = playback;
  if (!source) return;
  playback.source = undefined;
  source.onpositionchanged = null;
  source.onbufferended = null;
  source.clearBuffers();
  source.stop();
  source.disconnect();
}

/**
 * Plays streamed speech and follows native playback position when Kokoro supplies word timings.
 * Accepts the library's cancellation method and model revision; clears results on deletion
 * and stops queued audio and synthesis on unmount.
 * Optionally reports playing samples for visualization. Retains the last Kokoro speech in memory for replay without running the model.
 * Returns the spoken text, current word, playback state, and stream/replay/stop controls.
 * Completion waits for both synthesis and the last enqueued buffer, including queue underruns.
 */
export function useSpeechPlayback(cancelSynthesis: (() => void) | undefined, revision: number) {
  const operation = useRef<Playback | null>(null);
  const [text, setText] = useTaskState('', revision);
  const [words, setWords] = useTaskState<readonly KokoroTtsWord[]>([], revision);
  const [recording, setRecording] = useTaskState<RecordedSpeech | null>(null, revision);
  const [activeWord, setActiveWord] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [playing, setPlaying] = useState(false);

  const stop = useCallback(() => {
    const current = operation.current;
    if (!current || current.cancelled) return;
    current.cancelled = true;
    cancelSynthesis?.();
    releaseSource(current);
    current.finish();
    setPlaying(false);
    setActiveWord(-1);
  }, [cancelSynthesis]);

  useEffect(() => () => stop(), [stop]);

  const playStream = async (
    input: string,
    chunks: AsyncIterable<SpeechChunk>,
    replaying: boolean,
    onSamples?: OnSamples
  ) => {
    if (activePlayback) return;
    if (!replaying) setRecording(null);
    let resolveFinished = () => {};
    const finished = new Promise<void>((resolve) => {
      resolveFinished = resolve;
    });
    const current: Playback = { cancelled: false, finish: resolveFinished };
    activePlayback = current;
    operation.current = current;
    setText(input);
    setWords([]);
    setActiveWord(-1);
    setBusy(true);
    let context: AudioContext | undefined;
    try {
      context = playbackContext ??= new AudioContext({ sampleRate: KOKORO_SAMPLE_RATE });
      if (context.state === 'suspended') await context.resume();
      if (current.cancelled) return;
      const source = context.createBufferQueueSource();
      current.source = source;
      source.connect(context.destination);
      let started = false;
      let streamDone = false;
      let lastBufferId: string | null = null;
      let endedBufferId: string | null = null;
      const timedWords: KokoroTtsWord[] = [];
      const recordedChunks: KokoroTtsChunk[] = [];
      const timeline: { start: number; chunk: SpeechChunk }[] = [];
      let duration = 0;
      const finishIfDone = () => {
        if (streamDone && lastBufferId === endedBufferId) current.finish();
      };
      source.onbufferended = (event) => {
        if (current.cancelled) return;
        endedBufferId = event.bufferId ?? null;
        finishIfDone();
      };
      source.onpositionchangedInterval = 50;
      source.onpositionchanged = ({ value }) => {
        if (current.cancelled) return;
        if (onSamples) {
          const segment = timeline.findLast((item) => item.start <= value);
          if (!segment) return;
          const { audio, sampleRate } = segment.chunk;
          const offset = Math.floor((value - segment.start) * sampleRate);
          onSamples(audio.subarray(offset, offset + sampleRate / 20));
          return;
        }
        const index = timedWords.findIndex((word) => value >= word.start && value < word.end);
        setActiveWord((previous) => (previous === index ? previous : index));
      };
      for await (const chunk of chunks) {
        if (current.cancelled) break;
        if (!chunk.audio.length) continue;
        if (onSamples) {
          timeline.push({ start: duration, chunk });
          duration += chunk.audio.length / chunk.sampleRate;
        }
        const buffer = context.createBuffer(1, chunk.audio.length, chunk.sampleRate);
        buffer.copyToChannel(chunk.audio as Float32Array<ArrayBuffer>, 0);
        lastBufferId = source.enqueueBuffer(buffer);
        if ('words' in chunk) {
          if (!replaying) recordedChunks.push(chunk);
          timedWords.push(...chunk.words);
          setWords([...timedWords]);
        }
        if (!started) {
          started = true;
          source.start(0, 0);
          setPlaying(true);
        }
      }
      streamDone = true;
      if (!replaying && !current.cancelled && recordedChunks.length) {
        setRecording({ text: input, chunks: recordedChunks });
      }
      finishIfDone();
      await finished;
    } catch (cause) {
      if (!current.cancelled) {
        cancelSynthesis?.();
        throw cause;
      }
    } finally {
      // Keep the run gate closed until the generator and the audio context are idle.
      current.cancelled = true;
      releaseSource(current);
      if (context?.state === 'running') await context.suspend().catch(() => {});
      activePlayback = null;
      operation.current = null;
      setBusy(false);
      setPlaying(false);
      setActiveWord(-1);
    }
  };

  const play = (input: string, chunks: AsyncIterable<SpeechChunk>, onSamples?: OnSamples) =>
    playStream(input, chunks, false, onSamples);
  const replay = async () => {
    if (!recording) return;
    const savedChunks = recording.chunks;
    async function* chunks() {
      yield* savedChunks;
    }
    await playStream(recording.text, chunks(), true);
  };

  return {
    text,
    words,
    activeWord,
    busy,
    playing,
    canReplay: !!recording && !busy,
    play,
    replay,
    stop,
  };
}
