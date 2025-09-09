import type { Dispatch } from 'react';

import type { WorkflowStep } from '@/models/workflow';
import type { FlowAction } from '@/types/flowstate';
import type { UseAPIReturn } from '@/hooks/useAPI';
import type { ToastContextProps } from '@/context/contexts';

import { TreeArrayHelpers } from '@/utils/tree.helpers';
import { exampleWorkflow } from '@/data/workflow';
export class WorkflowService {
  static addStep = async (
    step: WorkflowStep,
    steps: WorkflowStep[],
    dispatch: Dispatch<FlowAction>
  ): Promise<void> => {
    steps = TreeArrayHelpers.addNode(steps, step);

    dispatch({ type: 'ADD_STEP', payload: steps });
    dispatch({ type: 'SET_SELECTED_STEP', payload: step.id });
  };

  static deleteStep = async (
    id: string,
    steps: WorkflowStep[],
    dispatch: Dispatch<FlowAction>
  ): Promise<void> => {
    steps = TreeArrayHelpers.deleteNode(steps, id);

    dispatch({ type: 'UPDATE_STEP', payload: steps });
  };

  static run = async (
    api: UseAPIReturn,
    nodes: WorkflowStep[],
    toast: ToastContextProps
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
