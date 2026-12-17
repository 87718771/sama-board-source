export type BaseTenValue = 1000 | 100 | 10 | 1;

/** Legacy levels describe equivalent representations of exactly one thousand. */
export function baseTenBlocksForLevel(level: 0 | 1 | 2 | 3 = 0): number[] {
  if (level === 1) return Array.from({ length: 10 }, () => 100);
  if (level === 2) return Array.from({ length: 100 }, () => 10);
  if (level === 3) return Array.from({ length: 1000 }, () => 1);
  return [1000];
}

/** Split only the indexed package into ten of the next smaller magnitude. */
export function splitBaseTenBlock(blocks: readonly number[], index: number): number[] {
  const value = blocks[index];
  if (!Number.isInteger(index) || index < 0 || index >= blocks.length ||
      (value !== 1000 && value !== 100 && value !== 10)) return [...blocks];
  return [...blocks.slice(0, index), ...Array.from({ length: 10 }, () => value / 10), ...blocks.slice(index + 1)];
}

export function summarizeBaseTen(blocks: readonly number[]) {
  const counts: Record<BaseTenValue, number> = { 1000: 0, 100: 0, 10: 0, 1: 0 };
  let total = 0;
  for (const value of blocks) {
    total += value;
    if (value === 1000 || value === 100 || value === 10 || value === 1) counts[value] += 1;
  }
  return { total, counts };
}

/** The explicit touch control always opens the first largest remaining package. */
export function firstSplittableBaseTenIndex(blocks: readonly number[]): number {
  for (const value of [1000, 100, 10]) {
    const index = blocks.indexOf(value);
    if (index !== -1) return index;
  }
  return -1;
}
