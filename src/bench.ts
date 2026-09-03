import { performance } from 'node:perf_hooks';

import {
  scoreVectors,
  topScored,
  type ScoredEntry,
  type VectorEntry,
} from './scoring.ts';

export interface BenchOptions {
  iters: number;
  topK?: number;
  now?: () => number;
}

export interface BenchResult {
  iterations: number;
  vectorCount: number;
  topK: number;
  timingsMs: number[];
  p50Ms: number;
  p95Ms: number;
  meanMs: number;
  minMs: number;
  maxMs: number;
  top: ScoredEntry[];
}

export function percentile(sortedValues: readonly number[], p: number): number {
  if (p < 0 || p > 100) {
    throw new Error('percentile must be between 0 and 100');
  }
  if (sortedValues.length === 0) {
    return 0;
  }
  const rank = (p / 100) * (sortedValues.length - 1);
  const lowerIndex = Math.floor(rank);
  const upperIndex = Math.ceil(rank);
  const weight = rank - lowerIndex;
  return sortedValues[lowerIndex] + (sortedValues[upperIndex] - sortedValues[lowerIndex]) * weight;
}

export function runBenchmark(
  entries: readonly VectorEntry[],
  query: readonly number[],
  options: BenchOptions,
): BenchResult {
  if (entries.length === 0) {
    throw new Error('need at least one vector to score');
  }
  if (!Number.isInteger(options.iters) || options.iters < 1) {
    throw new Error('iters must be a positive integer');
  }
  const topK = options.topK ?? 5;
  if (!Number.isInteger(topK) || topK < 0) {
    throw new Error('topK must be a non-negative integer');
  }
  const now = options.now ?? (() => performance.now());
  const timingsMs: number[] = [];
  let lastScores: ScoredEntry[] = [];

  for (let iteration = 0; iteration < options.iters; iteration += 1) {
    const started = now();
    lastScores = scoreVectors(query, entries);
    const finished = now();
    timingsMs.push(Math.max(0, finished - started));
  }

  const sorted = [...timingsMs].sort((left, right) => left - right);
  const total = timingsMs.reduce((sum, value) => sum + value, 0);

  return {
    iterations: options.iters,
    vectorCount: entries.length,
    topK,
    timingsMs,
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    meanMs: total / timingsMs.length,
    minMs: sorted[0],
    maxMs: sorted[sorted.length - 1],
    top: topScored(lastScores, topK),
  };
}
