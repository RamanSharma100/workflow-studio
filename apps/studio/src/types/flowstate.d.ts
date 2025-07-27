import { WorkflowStep } from './workflow';

export type FlowState = {
  steps: WorkflowStep[];
  selectedStepId: string | null;
  edges: FlowEdge[];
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
  | { type: 'SET_SELECTED_STEP'; payload: string | null }
  | { type: 'ADD_EDGE'; payload: FlowEdge }
  | { type: 'REMOVE_EDGE'; payload: string };
