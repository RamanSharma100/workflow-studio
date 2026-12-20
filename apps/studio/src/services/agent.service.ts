import type { UseAPIReturn } from '@/hooks/useAPI';

export type AgentDTO = {
  id: string;
  runner_id: string;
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

export type RunnerDTO = {
  id: string;
  name: string;
  status: string;
  os: string[];
  last_seen_at: string;
  runner_meta?: Record<string, unknown>;
};

export type CreateAgentPayload = {
  runner_id: string;
  name: string;
  description?: string;
  type?: string;
  capabilities?: unknown[];
  metadata?: Record<string, unknown>;
};

export class AgentService {
  static getAll = async (api: UseAPIReturn): Promise<AgentDTO[]> => {
    const result = await api.get('/agents');
    return Array.isArray(result) ? result : (result?.data ?? []);
  };

  static getRunners = async (api: UseAPIReturn): Promise<RunnerDTO[]> => {
    const result = await api.get('/runner/list');
    return Array.isArray(result) ? result : (result?.data ?? []);
  };

  static create = async (
    api: UseAPIReturn,
    payload: CreateAgentPayload,
  ): Promise<AgentDTO> => {
    return await api.post('/agents', payload);
  };

  static delete = async (api: UseAPIReturn, id: string): Promise<void> => {
    return await api.delete(`/agents/${id}`);
  };

  static toggleStatus = async (
    api: UseAPIReturn,
    id: string,
    enabled: boolean,
  ): Promise<AgentDTO> => {
    return await api.patch(`/agents/${id}`, { enabled });
  };
}
