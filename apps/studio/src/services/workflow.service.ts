import type { Dispatch } from 'react';

import type { Workflow, WorkflowStep } from '@/models/workflow';
import type { FlowAction } from '@/types/flowstate';
import type { UseAPIReturn } from '@/hooks/useAPI';
import type { ToastContextProps } from '@/context/contexts';

import { TreeArrayHelpers } from '@/utils/tree.helpers';
import { exampleWorkflow } from '@/data/workflow';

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
    return await api.get('/workflows');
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
    _nodes: WorkflowStep[],
    toast: ToastContextProps,
  ) => {
    // if (nodes[0].children?.length === 0) {
    //   return toast.error('Please add alteast one action to run worflow');
    // }
    const res = await api.post(`/agent/trigger`, {
      session_id: 'test_Session',
      workflow: exampleWorkflow,
    });

    const txt = res?.data?.text || res?.data?.message || res?.data || res;
    console.log('Trigger response:', txt);
    toast.success(txt);
  };
}
