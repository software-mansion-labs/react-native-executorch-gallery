/** Buffers a short lead-in while waiting for speech and limits each turn to one Whisper window. */
export function createVoiceTurn(rate: number) {
  const chunks: Float32Array[] = [];
  let length = 0;
  let heard = false;
  return {
    append(samples: Float32Array, event?: 'speechStart' | 'speechEnd') {
      chunks.push(samples);
      length += samples.length;
      if (event === 'speechStart') heard = true;
      while (!heard && length > rate && chunks.length > 1) length -= chunks.shift()!.length;
      return heard && (event === 'speechEnd' || length >= rate * 30);
    },
    audio() {
      const audio = new Float32Array(Math.min(length, rate * 30));
      let offset = 0;
      for (const chunk of chunks) {
        audio.set(chunk.subarray(0, audio.length - offset), offset);
        offset += chunk.length;
      }
      return audio;
    },
  };
}
