import type { Workflow, WorkflowStep } from '@/models/workflow';

export type ExecutionLogItem = {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  stepId?: string;
  stepTitle?: string;
  message: string;
};

export type FlowState = {
  workflow: Workflow;
  selectedStepId: string | null;
  screenshot: string | null;
  history: WorkflowStep[][];
  historyIndex: number;
  executionLogs: ExecutionLogItem[];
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
  | { type: 'ADD_EXECUTION_LOG'; payload: ExecutionLogItem }
  | { type: 'CLEAR_EXECUTION_LOGS' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'REMOVE_EDGE'; payload: string };

