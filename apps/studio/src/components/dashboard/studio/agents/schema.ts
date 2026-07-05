import z from 'zod';

export type AgentDTO = {
  id: string;
  runner_id?: string;
  name: string;
  description: string;
  type: string;
  status: string;
  enabled: boolean;
  capabilities: unknown[];
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export const agentFormSchema = z.object({
  name: z.string().min(3, 'Agent name must be at least 3 characters'),
  description: z.string().max(280).optional().default(''),
  type: z.enum(['agent', 'tool']).default('agent'),
  runnerId: z.string().min(1, 'Please select a runner target'),
});
