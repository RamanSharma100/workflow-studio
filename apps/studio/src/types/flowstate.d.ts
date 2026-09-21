import type { Workflow, WorkflowStep, FlowEdge } from '@/models/workflow';

export type { FlowEdge };

export type ExecutionLogItem = {
  id: string;
  timestamp: string;
  level: 'info' | 'success' | 'warn' | 'error';
  stepId?: string;
  stepTitle?: string;
  message: string;
};

export type GraphSnapshot = {
  steps: WorkflowStep[];
  edges: FlowEdge[];
};

export type FlowState = {
  workflow: Workflow & { edges?: FlowEdge[] };
  selectedStepId: string | null;
  screenshot: string | null;
  history: GraphSnapshot[];
  historyIndex: number;
  executionLogs: ExecutionLogItem[];
};

export type FlowAction =
  | {
      type: 'ADD_STEP' | 'UPDATE_STEP' | 'REMOVE_STEP';
      payload: WorkflowStep[];
    }
  | {
      type: 'SET_EDGES';
      payload: FlowEdge[];
    }
  | {
      type: 'UPDATE_GRAPH';
      payload: {
        steps: WorkflowStep[];
        edges: FlowEdge[];
      };
    }
  | {
      type: 'UPDATE_WORKFLOW';
      payload: Partial<Workflow & { edges?: FlowEdge[] }>;
    }
  | { type: 'SET_SELECTED_STEP'; payload: string | null }
  | { type: 'SET_SCREENSHOT'; payload: string | null }
  | { type: 'ADD_EXECUTION_LOG'; payload: ExecutionLogItem }
  | { type: 'CLEAR_EXECUTION_LOGS' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'REMOVE_EDGE'; payload: string }
  | { type: 'ADD_EDGE'; payload: FlowEdge };


