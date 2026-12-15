import { z } from 'zod';

export const createProjectSchema = z.object({
  name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(80),
  environment: z.enum(['production', 'staging', 'development']).default('production'),
  sourceType: z
    .enum(['llm_gateway', 'github_repo', 'cloud_storage', 'api_logs', 'dataset'])
    .default('llm_gateway'),
  description: z.string().trim().max(300).optional().default(''),
});

export const updateProjectSchema = createProjectSchema.partial();
