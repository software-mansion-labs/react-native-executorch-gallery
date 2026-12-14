import assert from 'node:assert/strict';
import test from 'node:test';

import { createVoiceTurn } from '../src/lib/voice-turn.ts';

test('silence stays bounded until speech starts and a pause ends the turn', () => {
  const turn = createVoiceTurn(2);
  for (let i = 0; i < 100; i++) assert.equal(turn.append(Float32Array.of(i)), false);
  assert.equal(turn.append(Float32Array.of(100), 'speechStart'), false);
  assert.equal(turn.append(Float32Array.of(101)), false);
  assert.equal(turn.append(Float32Array.of(102), 'speechEnd'), true);
  assert.deepEqual([...turn.audio()], [98, 99, 100, 101, 102]);
});

test('manual send can read the turn before silence and continuous speech stops at 30 seconds', () => {
  const turn = createVoiceTurn(2);
  assert.equal(turn.append(Float32Array.of(1, 2), 'speechStart'), false);
  assert.deepEqual([...turn.audio()], [1, 2]);
  assert.equal(turn.append(new Float32Array(59)), true);
  assert.equal(turn.audio().length, 60);
});
