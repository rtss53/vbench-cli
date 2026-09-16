import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { runBenchmark } from './bench.ts';
import { parseVectorEntries } from './scoring.ts';

interface CliOptions {
  file: string;
  iters: number;
  topK: number;
  queryIndex: number;
  json: boolean;
  help: boolean;
}

function usage(): string {
  return `Usage: vbench <vectors.json> [options]

Options:
  --iters <n>        scoring passes to time (default: 100)
  --top <n>          matches to print (default: 5)
  --query-index <n>  vector used as query (default: 0)
  --json             print machine-readable output
  -h, --help         show this help`;
}

function parseInteger(flag: string, raw: string | undefined, minimum: number): number {
  if (raw === undefined || !/^[0-9]+$/.test(raw)) {
    throw new Error(`${flag} expects an integer >= ${minimum}`);
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < minimum) {
    throw new Error(`${flag} expects an integer >= ${minimum}`);
  }
  return value;
}

export function parseArgs(argv: readonly string[]): CliOptions {
  const options: CliOptions = {
    file: '',
    iters: 100,
    topK: 5,
    queryIndex: 0,
    json: false,
    help: false,
  };
  const positionals: string[] = [];

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    } else if (arg === '--json') {
      options.json = true;
    } else if (arg === '--iters') {
      index += 1;
      options.iters = parseInteger(arg, argv[index], 1);
    } else if (arg === '--top') {
      index += 1;
      options.topK = parseInteger(arg, argv[index], 0);
    } else if (arg === '--query-index') {
      index += 1;
      options.queryIndex = parseInteger(arg, argv[index], 0);
    } else if (arg.startsWith('-')) {
      throw new Error(`unknown flag: ${arg}`);
    } else {
      positionals.push(arg);
    }
  }

  if (options.help) {
    return options;
  }
  if (positionals.length !== 1) {
    throw new Error('expected exactly one vectors file');
  }
  options.file = positionals[0];
  return options;
}

function formatMs(value: number): string {
  return value.toFixed(3);
}

export function main(argv: readonly string[] = process.argv.slice(2)): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      console.log(usage());
      return 0;
    }

    const raw: unknown = JSON.parse(readFileSync(resolve(options.file), 'utf8'));
    const entries = parseVectorEntries(raw);
    if (entries.length === 0) {
      throw new Error('no vectors found');
    }
    if (options.queryIndex >= entries.length) {
      throw new Error(`query index ${options.queryIndex} is outside 0..${entries.length - 1}`);
    }

    const result = runBenchmark(entries, entries[options.queryIndex].vector, {
      iters: options.iters,
      topK: options.topK,
    });

    if (options.json) {
      console.log(JSON.stringify({
        file: options.file,
        queryIndex: options.queryIndex,
        iterations: result.iterations,
        vectorCount: result.vectorCount,
        p50Ms: result.p50Ms,
        p95Ms: result.p95Ms,
        meanMs: result.meanMs,
        minMs: result.minMs,
        maxMs: result.maxMs,
        top: result.top,
      }, null, 2));
      return 0;
    }

    console.log(`vbench: ${result.vectorCount} vectors, query ${options.queryIndex}, ${result.iterations} iterations`);
    console.log(`p50 ${formatMs(result.p50Ms)} ms | p95 ${formatMs(result.p95Ms)} ms`);
    console.log(`mean ${formatMs(result.meanMs)} ms | min ${formatMs(result.minMs)} ms | max ${formatMs(result.maxMs)} ms`);
    console.log('top matches:');
    result.top.forEach((item, index) => {
      console.log(`  ${index + 1}. ${item.id} ${item.score.toFixed(4)}`);
    });
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`vbench: ${message}`);
    console.error(usage());
    return 1;
  }
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main();
}
