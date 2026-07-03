import z from 'zod';

export type AgentDTO = {
  id: string;
  name: string;
  os: string[];
  active: boolean;
  revoked: boolean;
  created_at: string;
  updated_at: string;
};

export const agentFormSchema = z.object({
  name: z.string().min(3, 'Agent name must be at least 3 characters'),
  os: z.string().min(2, 'Add at least one execution environment'),
});
