import { supabase } from '@/helpers/supabase';
import type { Tables } from '@/lib/supabase/types';

export type Stats = {
  agents: {
    total: number;
    active: number;
    online: number;
    inactive: number;
    metadata: Partial<Tables<'agents'>>[];
    logs: Tables<'agent_logs'>[];
  };
};

export class DashboardService {
  static getStats = async (): Promise<Stats> => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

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
    if (!user) return statsData;

    // Fetch agents data with join to agent_logs to determine activity
    const { data: agents, error: agentsError } = await supabase
      .from('agents')
      .select(
        'id, name, created_at, updated_at, status, active, last_seen_at, os, revoked, agent_logs(*)',
      )
      .order('created_at', { ascending: false })
      .eq('user_id', user.id);

    if (agentsError) {
      console.error('Error fetching agents:', agentsError);
      return statsData;
    }

    if (agents?.length > 0) {
      statsData.agents.total = agents.length;
      agents.forEach((agent) => {
        if (agent.active) {
          statsData.agents.active += 1;
        } else {
          statsData.agents.inactive += 1;
        }

        if (agent.status === 'online') {
          statsData.agents.online += 1;
        }

        statsData.agents.metadata.push({
          id: agent.id,
          name: agent.name,
          created_at: agent.created_at,
          updated_at: agent.updated_at,
          status: agent.status,
          active: agent.active,
          last_seen_at: agent.last_seen_at,
          os: agent.os,
          revoked: agent.revoked,
          user_id: user.id,
        });
        if (agent.agent_logs && agent.agent_logs.length > 0) {
          statsData.agents.logs.push(...agent.agent_logs);
        }
      });

      return statsData;
    }

    return statsData;
  };
}
