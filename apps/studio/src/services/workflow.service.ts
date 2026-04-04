import type { Dispatch } from 'react';

import type { Workflow, WorkflowStep } from '@/models/workflow';
import type { FlowAction } from '@/types/flowstate';
import type { UseAPIReturn } from '@/hooks/useAPI';
import type { ToastContextProps } from '@/context/contexts';

import { TreeArrayHelpers } from '@/utils/tree.helpers';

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
      data: workflow.data ?? null,
    };

    return await api.post('/workflows', payload);
  };

  static getAll = async (api: UseAPIReturn): Promise<WorkflowData[]> => {
    try {
      const result = await api.get('/workflows');
      console.log('🔍 WorkflowService.getAll() raw result:', result);
      console.log(
        '🔍 Result type:',
        typeof result,
        'Is array?',
        Array.isArray(result),
      );
      if (result && typeof result === 'object') {
        console.log('🔍 Result keys:', Object.keys(result));
      }
      const workflows = Array.isArray(result) ? result : result?.data || [];
      console.log(
        '🔍 Parsed workflows:',
        workflows,
        'Count:',
        workflows.length,
      );
      return workflows;
    } catch (error: any) {
      console.error('❌ WorkflowService.getAll() error:', error);
      console.error('❌ Error message:', error.message);
      console.error('❌ Error code:', error.code);
      if (error.response) {
        console.error('❌ Response status:', error.response.status);
        console.error('❌ Response data:', error.response.data);
      }
      throw error;
    }
  };

  static getById = async (
    api: UseAPIReturn,
    id: string,
  ): Promise<WorkflowData> => {
    return await api.get(`/workflows/${id}`);
  };

  static update = async (
    api: UseAPIReturn,
    id: string,
    workflow: Partial<WorkflowData>,
  ): Promise<WorkflowData> => {
    const payload = {
      name: workflow.name,
      description: workflow.description,
      data: workflow.data,
    };
    return await api.patch(`/workflows/${id}`, payload);
  };

  static delete = async (api: UseAPIReturn, id: string): Promise<void> => {
    return await api.delete(`/workflows/${id}`);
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
    workflow: Workflow, // Pass the whole workflow object
    toast: ToastContextProps,
  ) => {
    // Recursive function to check if we have any functional nodes (non-terminal)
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

    try {
      const res = await api.post(`/agent/trigger`, {
        session_id: `session_${Date.now()}`,
        workflow: workflow,
      });

      const message = res?.message || 'Workflow triggered successfully';
      toast.success(message);
    } catch (error: any) {
      console.error('Trigger failed:', error);

      let errorMessage = 'Execution failed';

      if (error.response) {
        // Backend received the request and responded with a non-2xx status
        errorMessage =
          typeof error.response.data === 'string'
            ? error.response.data
            : error.response.data.message ||
              error.response.data.error ||
              errorMessage;
      } else if (error.request) {
        // Request was made but no response was received (Network Error / Server Offline)
        errorMessage =
          'Network Error: Cannot reach the backend server. Is it running on port 8080?';
      } else {
        // Something happened in setting up the request
        errorMessage = error.message;
      }

      toast.error(errorMessage);
    }
  };
}
