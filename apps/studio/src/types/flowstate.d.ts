import type { Workflow, WorkflowStep } from '@/models/workflow';

export type FlowState = {
  workflow: Workflow;
  selectedStepId: string | null;
  screenshot: string | null;
  // edges: FlowEdge[];
};

export type FlowEdge = {
  id: string;
  source: string;
  target: string;
};

export type FlowAction =
  | {
    type: 'ADD_STEP' | 'UPDATE_STEP' | 'REMOVE_STEP';
    payload: WorkflowStep[];
  }
  | {
    type: 'UPDATE_WORKFLOW';
    payload: Partial<Workflow>;
  }
  | { type: 'SET_SELECTED_STEP'; payload: string | null }
  | { type: 'SET_SCREENSHOT'; payload: string | null }
  // | { type: 'ADD_EDGE'; payload: FlowEdge }
  | { type: 'REMOVE_EDGE'; payload: string };
