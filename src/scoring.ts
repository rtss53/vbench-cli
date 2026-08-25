export interface VectorEntry {
  id: string;
  vector: number[];
}

export interface ScoredEntry {
  id: string;
  score: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function dotProduct(a: readonly number[], b: readonly number[]): number {
  if (a.length !== b.length) {
    throw new Error(`vector length mismatch: ${a.length} vs ${b.length}`);
  }
  let total = 0;
  for (let index = 0; index < a.length; index += 1) {
    total += a[index] * b[index];
  }
  return total;
}

export function vectorMagnitude(vector: readonly number[]): number {
  let sum = 0;
  for (const value of vector) {
    sum += value * value;
  }
  return Math.sqrt(sum);
}

export function cosineSimilarity(a: readonly number[], b: readonly number[]): number {
  const magnitudeA = vectorMagnitude(a);
  const magnitudeB = vectorMagnitude(b);
  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }
  return dotProduct(a, b) / (magnitudeA * magnitudeB);
}

export function scoreVectors(query: readonly number[], entries: readonly VectorEntry[]): ScoredEntry[] {
  return entries
    .map((entry) => ({ id: entry.id, score: cosineSimilarity(query, entry.vector) }))
    .sort((left, right) => right.score - left.score || left.id.localeCompare(right.id));
}

export function topScored(scores: readonly ScoredEntry[], limit: number): ScoredEntry[] {
  if (!Number.isInteger(limit) || limit < 0) {
    throw new Error('top limit must be a non-negative integer');
  }
  return scores.slice(0, limit);
}

export function parseVectorEntries(raw: unknown): VectorEntry[] {
  const source = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.vectors)
      ? raw.vectors
      : null;

  if (source === null) {
    throw new Error('expected an array or an object with a vectors array');
  }

  const seen = new Set<string>();
  return source.map((item, index) => {
    if (!isRecord(item)) {
      throw new Error(`entry ${index} must be an object`);
    }
    if (typeof item.id !== 'string' || item.id.trim() === '') {
      throw new Error(`entry ${index} needs a non-empty id`);
    }
    if (seen.has(item.id)) {
      throw new Error(`duplicate id: ${item.id}`);
    }
    seen.add(item.id);
    if (!Array.isArray(item.vector) || item.vector.length === 0) {
      throw new Error(`entry ${item.id} needs a non-empty vector array`);
    }
    const vector = item.vector.map((value, vectorIndex) => {
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`entry ${item.id} has a non-finite value at index ${vectorIndex}`);
      }
      return value;
    });
    return { id: item.id, vector };
  });
}
