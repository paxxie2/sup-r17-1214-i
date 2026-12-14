import { validBounds } from './bounds.mjs';

export const add = (a, b) => a + b;

export const clamp = (n, lo, hi) => {
  if (!validBounds(lo, hi)) return null;
  if (n < lo) return lo;
  if (n > hi) return hi;
  return n;
};

export const clampPercent = (n) => clamp(n, 0, 100);
