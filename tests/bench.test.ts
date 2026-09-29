import assert from 'node:assert/strict';
import { test } from 'node:test';

import { percentile, runBenchmark } from '../src/bench.ts';
import {
  cosineSimilarity,
  parseVectorEntries,
  scoreVectors,
  topScored,
} from '../src/scoring.ts';

test('cosine similarity handles orthogonal and identical vectors', () => {
  assert.equal(cosineSimilarity([1, 0], [0, 1]), 0);
  assert.equal(cosineSimilarity([2, 0], [3, 0]), 1);
  assert.equal(cosineSimilarity([0, 0], [1, 2]), 0);
});

test('scoreVectors sorts by score then id', () => {
  const scores = scoreVectors([1, 0], [
    { id: 'b', vector: [1, 0] },
    { id: 'a', vector: [1, 0] },
    { id: 'c', vector: [0, 1] },
  ]);
  assert.deepEqual(scores.map((item) => item.id), ['a', 'b', 'c']);
  assert.equal(topScored(scores, 2).length, 2);
});

test('parseVectorEntries accepts arrays and vectors objects', () => {
  assert.equal(parseVectorEntries([{ id: 'x', vector: [1, 2] }]).length, 1);
  assert.equal(parseVectorEntries({ vectors: [{ id: 'y', vector: [3, 4] }] }).length, 1);
  assert.throws(() => parseVectorEntries([{ id: 'x', vector: [] }]), /non-empty vector/);
  assert.throws(() => parseVectorEntries([{ id: 'x', vector: [1] }, { id: 'x', vector: [2] }]), /duplicate/);
});

test('percentile interpolates between sorted values', () => {
  assert.equal(percentile([1, 2, 3, 4, 5], 50), 3);
  assert.ok(Math.abs(percentile([1, 2, 3, 4, 5], 95) - 4.8) < 1e-9);
  assert.throws(() => percentile([1], 101), /between 0 and 100/);
});

test('runBenchmark reports p95 with a fake clock', () => {
  const readings = [0, 1, 0, 2, 0, 3, 0, 4, 0, 5];
  const now = () => readings.shift() ?? 0;
  const result = runBenchmark(
    [
      { id: 'a', vector: [1, 0] },
      { id: 'b', vector: [0.5, 0.5] },
    ],
    [1, 0],
    { iters: 5, topK: 1, now },
  );
  assert.equal(result.iterations, 5);
  assert.ok(Math.abs(result.p95Ms - 4.8) < 1e-9);
  assert.equal(result.meanMs, 3);
  assert.equal(result.top[0].id, 'a');
});
