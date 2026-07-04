import type { UseAPIReturn } from '@/hooks/useAPI';

export type AgentSummary = {
  id: string;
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

export type Stats = {
  agents: {
    total: number;
    active: number;
    online: number;
    inactive: number;
    metadata: AgentSummary[];
    logs: never[];
  };
};

export class DashboardService {
  static getStats = async (api: UseAPIReturn): Promise<Stats> => {
    const statsData: Stats = {
      agents: {
        total: 0,
        active: 0,
        online: 0,
        inactive: 0,
        metadata: [],
        logs: [],
      },
    };

    try {
      const agents = (await api.get('/agents')) as AgentSummary[];

      if (!Array.isArray(agents) || agents.length === 0) {
        return statsData;
      }

      statsData.agents.total = agents.length;

      agents.forEach((agent) => {
        if (agent.enabled && agent.status !== 'revoked') {
          statsData.agents.active += 1;
        } else {
          statsData.agents.inactive += 1;
        }

        if (agent.status === 'online' && agent.enabled) {
          statsData.agents.online += 1;
        }

        statsData.agents.metadata.push(agent);
      });

      return statsData;
    } catch (error: any) {
      if (error?.response?.status === 401 || error?.response?.status === 404) {
        return statsData;
      }

      throw error;
    }
  };
}
