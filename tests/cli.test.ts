import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseArgs } from '../src/cli.ts';

test('parseArgs accepts the documented flags', () => {
  const options = parseArgs(['vectors.json', '--iters', '2', '--top', '1', '--query-index', '0']);
  assert.equal(options.file, 'vectors.json');
  assert.equal(options.iters, 2);
  assert.equal(options.topK, 1);
  assert.equal(options.queryIndex, 0);
});

test('parseArgs rejects unknown flags and bad counts', () => {
  assert.throws(() => parseArgs(['vectors.json', '--wat']), /unknown flag/);
  assert.throws(() => parseArgs(['vectors.json', '--iters', '0']), /integer/);
});
