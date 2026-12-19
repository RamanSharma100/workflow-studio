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

export type ExecutionArtifactItem = {
  id: string;
  stepId: string;
  stepTitle?: string;
  filename: string;
  format: 'csv' | 'xls' | 'xlsx' | 'excel' | 'json';
  mimeType?: string;
  content?: string;
  rows?: unknown;
  rowCount: number;
  localPath?: string;
  timestamp: string;
};

export type StreamConnectionStatus = 'connecting' | 'connected' | 'polling';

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
  executionArtifacts: ExecutionArtifactItem[];
  streamStatus: StreamConnectionStatus;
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
  | { type: 'ADD_EXECUTION_ARTIFACT'; payload: ExecutionArtifactItem }
  | { type: 'CLEAR_EXECUTION_ARTIFACTS' }
  | { type: 'SET_STREAM_STATUS'; payload: StreamConnectionStatus }
  | { type: 'RESET_STEP_STATUSES' }
  | { type: 'UNDO' }
  | { type: 'REDO' }
  | { type: 'REMOVE_EDGE'; payload: string }
  | { type: 'ADD_EDGE'; payload: FlowEdge };


