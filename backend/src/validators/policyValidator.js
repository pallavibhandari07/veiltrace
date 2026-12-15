import { z } from 'zod';

const NESTED_QUANTIFIER_RX = /\([^)]*[+*][^)]*\)[+*{]/;

export function isSafeRegexPattern(pattern) {
  if (!pattern || pattern.length > 300) return false;
  if (NESTED_QUANTIFIER_RX.test(pattern)) return false;
  try {
    // Reject empty-matching patterns that can loop infinitely on global exec
    const compiled = new RegExp(pattern, 'g');
    return !compiled.test('');
  } catch {
    return false;
  }
}

export const createPolicySchema = z.object({
  name: z.string().trim().min(2).max(100),
  category: z.enum(['secret', 'pii', 'financial', 'healthcare', 'prompt_injection', 'custom']),
  severity: z.enum(['critical', 'high', 'medium', 'low']),
  pattern: z
    .string()
    .trim()
    .min(2)
    .max(300)
    .refine(isSafeRegexPattern, 'Pattern must be a valid, non-empty-matching, ReDoS-safe regular expression'),
  complianceFrameworks: z.array(z.string().trim().min(1).max(30)).max(10).default([]),
  action: z.enum(['block', 'redact', 'alert']).default('redact'),
  enabled: z.boolean().default(true),
  description: z.string().trim().max(300).optional().default(''),
});

export const updatePolicySchema = createPolicySchema.partial();
