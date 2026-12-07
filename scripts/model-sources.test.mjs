import assert from 'node:assert/strict';
import test from 'node:test';

import { getModelDownloadSources } from '../src/lib/model-sources.ts';

const programPath = 'https://example.com/model.pte';
const firstDataMap = 'https://example.com/weights-0.ptd';
const secondDataMap = 'https://example.com/weights-1.ptd';

test('model controls track every remote program and data file once', () => {
  assert.deepEqual(getModelDownloadSources(programPath), [programPath]);
  assert.deepEqual(getModelDownloadSources({ programPath, dataMapPath: firstDataMap }), [
    programPath,
    firstDataMap,
  ]);
  assert.deepEqual(
    getModelDownloadSources([
      { programPath, dataMapPath: [firstDataMap, secondDataMap, '/bundled/local.ptd'] },
      firstDataMap,
      { programLoader: { size: () => 0, load: () => new ArrayBuffer(0) } },
    ]),
    [programPath, firstDataMap, secondDataMap]
  );
});
