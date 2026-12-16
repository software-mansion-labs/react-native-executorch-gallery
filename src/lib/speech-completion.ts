/** Wait for the final buffer, even if the queue runs dry between generated chunks. */
export function createSpeechCompletion(clock: { readonly currentTime: number }) {
  let lastId: string | null = null;
  let endedId: string | null = null;
  let endTime = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let resolve: () => void;
  const finished = new Promise<void>((done) => {
    resolve = done;
  });

  function finish() {
    clearTimeout(timer);
    resolve();
  }

  // A native buffer-ended event can be lost. Check the audio clock so time spent
  // suspended never counts as speech. Allow a short margin for render latency.
  function checkClock() {
    const remaining = endTime + 0.15 - clock.currentTime;
    if (remaining <= 0) finish();
    else timer = setTimeout(checkClock, Math.max(50, remaining * 1000));
  }

  return {
    enqueue(id: string, duration: number) {
      lastId = id;
      endTime = Math.max(endTime, clock.currentTime) + duration;
    },
    ended(id: string) {
      endedId = id;
      if (timer !== undefined && id === lastId) finish();
    },
    wait() {
      if (lastId === endedId) finish();
      else checkClock();
      return finished;
    },
    finish,
  };
}
