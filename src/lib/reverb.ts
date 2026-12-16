import {
  createReverbTextToSpeech,
  createWhisperSpeechToText,
  models,
} from 'react-native-executorch';

// The Core ML voice encoder can crash inside BNNS while learning a voice on iOS.
export const REVERB = models.textToSpeech.REVERB.XNNPACK_8DA8W;

export const WHISPER = models.speechToText.WHISPER.EN.TINY.DEFAULT;

/** Transcribe the same clip with Whisper's built-in VAD, then release it before loading Reverb. */
export async function transcribeSample(
  resource: typeof WHISPER,
  audio: Float32Array,
  signal: AbortSignal
) {
  // Keep the original 24 kHz recording for Reverb. Average each 1.5-sample interval for Whisper at 16 kHz.
  const pcm = new Float32Array(Math.floor(audio.length / 3) * 2);
  for (let i = 0, j = 0; j < pcm.length; i += 3, j += 2) {
    pcm[j] = (2 * audio[i] + audio[i + 1]) / 3;
    pcm[j + 1] = (audio[i + 1] + 2 * audio[i + 2]) / 3;
  }
  const whisper = await createWhisperSpeechToText(resource);
  const stop = () => whisper.transcribeStop();
  try {
    if (signal.aborted) return '';
    signal.addEventListener('abort', stop);
    const text = await whisper.transcribe(pcm, { language: 'en' });
    return text.replace(/\[[^\]]*\]|\([^)]*\)/g, ' ').trim();
  } finally {
    signal.removeEventListener('abort', stop);
    whisper.dispose();
  }
}

/** Keep only the voice codes. Reverb otherwise retains the encoder throughout synthesis. */
export async function encodeVoice(
  resource: typeof REVERB,
  audio: Float32Array,
  transcript: string,
  signal: AbortSignal
) {
  const encoder = await createReverbTextToSpeech(resource);
  try {
    if (signal.aborted) return;
    return await encoder.encodeVoice(audio, transcript, 'en');
  } finally {
    encoder.dispose();
  }
}
