import { z } from 'zod';

const objectIdRegex = /^[a-fA-F0-9]{24}$/;

export const textScanSchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Valid projectId is required'),
  sourceLabel: z.string().trim().min(1).max(140).default('Manual Payload Paste'),
  destinationLabel: z.string().trim().min(1).max(140).default('VeilTrace Security Audit'),
  content: z
    .string()
    .min(1, 'Payload content is required')
    .max(200000, 'Text payload exceeds 200,000 character limit'),
  enableAiAnalysis: z.union([z.boolean(), z.enum(['true', 'false'])]).optional().default(true),
});

export const fileScanFieldsSchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Valid projectId is required'),
  sourceLabel: z.string().trim().min(1).max(140).optional(),
  destinationLabel: z.string().trim().min(1).max(140).default('VeilTrace File Quarantine'),
  enableAiAnalysis: z.union([z.boolean(), z.enum(['true', 'false'])]).optional().default(true),
});

export const guardInspectSchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Valid projectId is required').optional(),
  prompt: z.string().min(1, 'Prompt is required').max(50000, 'Prompt exceeds 50,000 character limit'),
  sourceLabel: z.string().trim().min(1).max(140).default('AI Copilot Client'),
  destinationLabel: z.string().trim().min(1).max(140).default('Gemini Safe Gateway'),
  runSafeModel: z.boolean().optional().default(false),
});

export const triageFindingSchema = z.object({
  status: z.enum(['open', 'investigating', 'mitigated', 'false_positive']).optional(),
  analystNotes: z.string().trim().max(1000).optional(),
});

export const createApiKeySchema = z.object({
  projectId: z.string().regex(objectIdRegex, 'Valid projectId is required'),
  name: z.string().trim().min(2, 'API key name must be at least 2 characters').max(80),
});
