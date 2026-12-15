import { createReverbTextToSpeech, models } from 'react-native-executorch';

// The Core ML voice encoder can crash inside BNNS while learning a voice on iOS.
export const REVERB = models.textToSpeech.REVERB.XNNPACK_8DA8W;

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
