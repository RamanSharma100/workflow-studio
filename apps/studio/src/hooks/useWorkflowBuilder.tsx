'use client';

import { useState } from 'react';
import type { WorkflowStep } from '../types/workflow';

export const useWorkflowBuilder = () => {
  const [steps, setSteps] = useState<WorkflowStep[]>([]);

  const add = (step: WorkflowStep) => {
    setSteps((prev) => [...prev, step]);
  };

  const remove = (index: number) => {
    setSteps((prev) => prev.filter((_, i) => i !== index));
  };

  return {
    steps,
    add,
    remove,
  };
};
