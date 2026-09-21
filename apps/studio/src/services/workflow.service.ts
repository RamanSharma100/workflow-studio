import type { Dispatch } from 'react';

import type { Workflow, WorkflowStep } from '@/models/workflow';
import type { FlowAction } from '@/types/flowstate';
import type { UseAPIReturn } from '@/hooks/useAPI';
import type { ToastContextProps } from '@/context/contexts';

import { TreeArrayHelpers, graphToExecutionSteps } from '@/utils';

export type WorkflowData = {
  id: string;
  name: string;
  userId: string;
  description?: string;
  data?: Workflow;
  createdAt?: string;
  updatedAt?: string;
  lastRunAt?: string;
  lastRunStatus?: string;
};
export class WorkflowService {
  private static validate = (workflow: WorkflowData) => {
    type ValidationError = {
      field: string;
      message: string;
    };
    const errors: ValidationError[] = [];

    if (!workflow.name || workflow.name.trim() === '') {
      errors.push({ field: 'name', message: 'Name is required' });
    }

    return errors;
  };

  static new = async (
    api: UseAPIReturn,
    workflow: WorkflowData,
  ): Promise<WorkflowData> => {
    const errors = this.validate(workflow);
    if (errors.length > 0) {
      throw new Error(JSON.stringify(errors));
    }

    const payload = {
      name: workflow.name,
      description: workflow.description,
      data: workflow.data ? [workflow.data] : null,
    };

    return await api.post('/workflow', payload);
  };

  static getAll = async (
    api: UseAPIReturn,
    nodeType?: string,
  ): Promise<WorkflowData[]> => {
    try {
      const url = nodeType ? `/workflow?nodeType=${encodeURIComponent(nodeType)}` : '/workflow';
      const result = await api.get(url);
      const workflows = Array.isArray(result) ? result : result?.data || [];
      return workflows;
    } catch (error: any) {
      if (error?.response?.status === 401 || error?.response?.status === 404) {
        return [];
      }
      throw error;
    }
  };

  static getNodeAnalytics = async (
    api: UseAPIReturn,
  ): Promise<{ type: string; count: number }[]> => {
    try {
      const result = await api.get('/workflow/analytics/nodes');
      return Array.isArray(result) ? result : result?.data || [];
    } catch (error) {
      return [];
    }
  };


  static getById = async (
    api: UseAPIReturn,
    id: string,
  ): Promise<WorkflowData> => {
    return await api.get(`/workflow/${id}`);
  };

  static update = async (
    api: UseAPIReturn,
    id: string,
    workflow: Partial<WorkflowData>,
  ): Promise<WorkflowData> => {
    const payload = {
      name: workflow.name,
      description: workflow.description,
      data: workflow.data ? [workflow.data] : undefined,
    };
    return await api.patch(`/workflow/${id}`, payload);
  };

  static delete = async (api: UseAPIReturn, id: string): Promise<void> => {
    return await api.delete(`/workflow/${id}`);
  };

  static addStep = async (
    step: WorkflowStep,
    steps: WorkflowStep[],
    dispatch: Dispatch<FlowAction>,
  ): Promise<void> => {
    steps = TreeArrayHelpers.addNode(steps, step);

    dispatch({ type: 'ADD_STEP', payload: steps });
    dispatch({ type: 'SET_SELECTED_STEP', payload: step.id });
  };

  static deleteStep = async (
    id: string,
    steps: WorkflowStep[],
    dispatch: Dispatch<FlowAction>,
  ): Promise<void> => {
    steps = TreeArrayHelpers.deleteNode(steps, id);

    dispatch({ type: 'UPDATE_STEP', payload: steps });
  };

  static run = async (
    api: UseAPIReturn,
    workflow: Workflow,
    toast: ToastContextProps,
  ) => {
    const hasFunctionalSteps = (steps: WorkflowStep[]): boolean => {
      for (const step of steps) {
        if (step.domain !== 'terminal') return true;
        if (step.children && hasFunctionalSteps(step.children)) return true;
      }
      return false;
    };

    if (!workflow.steps || !hasFunctionalSteps(workflow.steps)) {
      return toast.error(
        'Please add at least one functional step to run the workflow',
      );
    }

    let targetAgentIds = workflow.settings?.agentIds || [];
    if (targetAgentIds.length === 0) {
      try {
        const runners = await api.get('/runner/list');
        const runnerList = Array.isArray(runners) ? runners : runners?.data || [];
        if (runnerList.length > 0) {
          const firstRunner = runnerList[0];
          targetAgentIds = [firstRunner.id || firstRunner.runner_id];
        } else {
          const agents = await api.get('/agents');
          const agentList = Array.isArray(agents) ? agents : agents?.data || [];
          if (agentList.length > 0) {
            const firstAgent = agentList[0];
            targetAgentIds = [firstAgent.id || firstAgent.runner_id];
          }
        }
      } catch {
        // ignore fallback fetch error
      }
    }

    if (targetAgentIds.length === 0) {
      return toast.error(
        'No active runner agent connected. Please start your runner service (cargo run) before running the workflow.',
      );
    }

    // Topologically sort execution steps from graph edges
    const orderedSteps = graphToExecutionSteps(
      workflow.steps,
      (workflow as any).edges || [],
    );

    const payloadWorkflow: Workflow = {
      ...workflow,
      steps: orderedSteps,
    };

    try {
      const res = await api.post(`/runner/trigger`, {
        session_id: `session_${Date.now()}`,
        workflow: payloadWorkflow,
        agent_ids: targetAgentIds,
      });

      const message = res?.message || 'Workflow triggered successfully';
      toast.success(message);
    } catch (error: any) {
      let errorMessage = 'Execution failed';

      if (error.response) {
        errorMessage =
          typeof error.response.data === 'string'
            ? error.response.data
            : error.response.data.message ||
              error.response.data.error ||
              errorMessage;
      } else if (error.request) {
        errorMessage =
          'Network Error: Cannot reach the backend server. Is it running on port 8080?';
      } else {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    }
  };
}
