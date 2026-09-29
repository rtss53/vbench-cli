# vbench-cli

A small benchmark for cosine similarity scoring. I use it to compare vector layouts before wiring a scorer into a bigger job, and to get a p95 number that is less optimistic than a single timing.

## What it does

- Loads a JSON array of records with `id` and `vector` fields, or an object with a `vectors` array.
- Treats one record as the query (`--query-index`, default `0`).
- Scores every record against the query with cosine similarity.
- Repeats the scoring loop for `--iters` runs and reports p50, p95, mean, min, and max.
- Prints the top matches after the final run.

## Usage

```sh
node --experimental-strip-types src/cli.ts vectors.json --iters 200
```

```text
vbench: 12 vectors, query 0, 200 iterations
p50 0.041 ms | p95 0.067 ms
mean 0.044 ms | min 0.031 ms | max 0.092 ms
top matches:
  1. alpha 1.0000
  2. beta 0.8731
```

Useful flags:

- `--iters <n>`: positive integer, default `100`.
- `--top <n>`: number of matches to print, default `5`.
- `--query-index <n>`: which loaded vector to use as the query, default `0`.
- `--json`: print the summary as JSON.

## Edge cases

- Empty vector arrays are rejected while loading.
- Vectors must all have the same length when scored.
- A zero-length vector would be invalid; a zero-magnitude vector scores `0`.
- The benchmark measures the scoring loop only, not JSON parsing.

## Tests

```sh
npm test
```

The tests use a fake clock so the percentile checks do not depend on machine speed. This is a micro-benchmark, not a full search benchmark.
