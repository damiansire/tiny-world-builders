/**
 * Random numbers with a seed: the same number always gives the same result, between 0 and 1. A sky or a
 * tree looks the same on each visit and in each test, without saving anything.
 */
export function azar(k: number): number {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

export function limitar(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}
