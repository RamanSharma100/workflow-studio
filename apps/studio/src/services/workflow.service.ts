import { TreeArrayHelpers } from '../utils/tree.helpers';

import type { Dispatch } from 'react';
import type { WorkflowStep } from '../types/workflow';
import type { FlowAction } from '../types/flowstate';

export class WorkflowService {
  static addStep = async (
    step: WorkflowStep,
    steps: WorkflowStep[],
    dispatch: Dispatch<FlowAction>
  ): Promise<void> => {
    steps = TreeArrayHelpers.addNode(steps, step);

    dispatch({ type: 'ADD_STEP', payload: steps });
  };
}
