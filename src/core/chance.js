// Chance that can be told again: with the same seed and the same keys the same fight happens.
let s = 1;
export const seed = (n) => { s = (n >>> 0) | 0; };
export const R = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
