/**
 * Computes Shannon entropy (bits per character) to detect high-randomness secrets.
 */
export function shannonEntropy(input) {
  if (!input || input.length === 0) return 0;
  const freq = new Map();
  for (const ch of input) {
    freq.set(ch, (freq.get(ch) || 0) + 1);
  }
  let entropy = 0;
  const len = input.length;
  for (const count of freq.values()) {
    const p = count / len;
    entropy -= p * Math.log2(p);
  }
  return Number(entropy.toFixed(3));
}

const TEST_PLACEHOLDER_PATTERNS = [
  /^example[_-]?(?:key|secret|token)?$/i,
  /^dummy[_-]?(?:key|secret|token)?$/i,
  /placeholder/i,
  /your[_-]?(?:api|secret|access)?[_-]?(?:key|token|password|secret)/i,
  /replace[_-]?with/i,
  /changeme/i,
  /^sample[_-]?(?:key|secret|token)?$/i,
  /^<[^>]+>$/,
  /^(?:0+|1+|123456789)$/,
];

export function isLikelyPlaceholderValue(value) {
  if (!value) return false;
  return TEST_PLACEHOLDER_PATTERNS.some((rx) => rx.test(value));
}
