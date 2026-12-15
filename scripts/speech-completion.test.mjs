import assert from 'node:assert/strict';
import test from 'node:test';

import { createSpeechCompletion } from '../src/lib/speech-completion.ts';

test('speech finishes when the last callback precedes synthesis completion', async () => {
  const playback = createSpeechCompletion({ currentTime: 0 });
  playback.enqueue('1', 1);
  playback.ended('1');
  await playback.wait();
});

test('a late callback for an earlier chunk cannot finish playback', async () => {
  const playback = createSpeechCompletion({ currentTime: 0 });
  playback.enqueue('1', 1);
  playback.enqueue('2', 2);
  let done = false;
  const finished = playback.wait().then(() => (done = true));
  playback.ended('1');
  await Promise.resolve();
  assert.equal(done, false);
  playback.ended('2');
  await finished;
});

test('missing final callback recovers after queued audio, synthesis gaps and suspension', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const clock = { currentTime: 0 };
  const playback = createSpeechCompletion(clock);
  playback.enqueue('1', 1);
  playback.ended('1');
  clock.currentTime = 3;
  playback.enqueue('2', 1);
  playback.enqueue('3', 1);
  let done = false;
  const finished = playback.wait().then(() => (done = true));
  clock.currentTime = 4.5;
  t.mock.timers.tick(10000);
  await Promise.resolve();
  assert.equal(done, false);
  clock.currentTime = 5.2;
  t.mock.timers.tick(1000);
  await finished;
});

test('stop resolves the wait even if the audio clock is suspended', async () => {
  const playback = createSpeechCompletion({ currentTime: 0 });
  playback.enqueue('1', 10);
  const finished = playback.wait();
  playback.finish();
  await finished;
});
