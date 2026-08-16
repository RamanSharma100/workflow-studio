import { useReducer, useEffect, type ReactNode } from 'react';
import type { FlowAction, FlowState } from '../types/flowstate';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowContext } from './contexts';
import { type Workflow, type WorkflowStep } from '@/models/workflow';
import { type WorkflowData } from '@/services/workflow.service';

const getInitialSteps = (data?: WorkflowStep[]): WorkflowStep[] => {
  if (data && data.length > 0) {
    return data;
  }
  return [
    {
      id: uuidv4(),
      title: 'Start',
      domain: 'terminal',
      action: 'none',
      app: 'none',
      config: {},
      position: { x: 0, y: 0 },
      onFail: 'stop',
      children: [],
    },
    {
      id: uuidv4(),
      title: 'End',
      domain: 'terminal',
      action: 'none',
      app: 'none',
      config: { ms: 0 },
      position: { x: 0, y: 0 },
      onFail: 'stop',
      children: [],
    },
  ];
};

const getInitialState = (workflowData?: WorkflowData): FlowState => {
  const dataObj = Array.isArray(workflowData?.data)
    ? workflowData.data[0]
    : workflowData?.data;

  const initialSteps = getInitialSteps(dataObj?.steps);

  return {
    workflow: {
      id: workflowData?.id || uuidv4(),
      name: workflowData?.name || 'Untitled Workflow',
      description: workflowData?.description || '',
      variables: dataObj?.variables || {},
      steps: initialSteps,
      settings: {
        execution: dataObj?.settings?.execution || 'sequential',
        os: dataObj?.settings?.os || 'linux',
        agentIds: dataObj?.settings?.agentIds || [],
        retry: dataObj?.settings?.retry || { count: 0, delayMs: 0 },
      },
    } as unknown as Workflow,
    selectedStepId: null,
    screenshot: null,
    history: [initialSteps],
    historyIndex: 0,
    executionLogs: [],
  };
};

const reducer = (state: FlowState, action: FlowAction): FlowState => {
  switch (action.type) {
    case 'ADD_STEP':
    case 'UPDATE_STEP':
    case 'REMOVE_STEP': {
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(action.payload);
      return {
        ...state,
        workflow: { ...state.workflow, steps: action.payload },
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'UNDO': {
      if (state.historyIndex <= 0) return state;
      const prevIndex = state.historyIndex - 1;
      const prevSteps = state.history[prevIndex];
      return {
        ...state,
        workflow: { ...state.workflow, steps: prevSteps },
        historyIndex: prevIndex,
      };
    }

    case 'REDO': {
      if (state.historyIndex >= state.history.length - 1) return state;
      const nextIndex = state.historyIndex + 1;
      const nextSteps = state.history[nextIndex];
      return {
        ...state,
        workflow: { ...state.workflow, steps: nextSteps },
        historyIndex: nextIndex,
      };
    }

    case 'UPDATE_WORKFLOW':
      return {
        ...state,
        workflow: {
          ...state.workflow,
          ...action.payload,
          settings: {
            ...state.workflow.settings,
            ...(action.payload.settings || {}),
          },
        },
      };

    case 'SET_SELECTED_STEP':
      return { ...state, selectedStepId: action.payload };

    case 'SET_SCREENSHOT':
      return { ...state, screenshot: action.payload };

    case 'ADD_EXECUTION_LOG':
      return {
        ...state,
        executionLogs: [...state.executionLogs, action.payload],
      };

    case 'CLEAR_EXECUTION_LOGS':
      return { ...state, executionLogs: [] };

    default:
      return state;
  }
};

type WorkflowProviderProps = {
  children: ReactNode;
  initialWorkflow?: WorkflowData;
};

const WorkflowProvider = ({
  children,
  initialWorkflow,
}: WorkflowProviderProps) => {
  const [state, dispatch] = useReducer(
    reducer,
    getInitialState(initialWorkflow),
  );

  useEffect(() => {
    if (
      initialWorkflow &&
      initialWorkflow.data &&
      initialWorkflow.data.steps &&
      initialWorkflow.data.steps.length > 0
    ) {
      if (initialWorkflow.data.steps !== state.workflow.steps) {
        dispatch({ type: 'UPDATE_STEP', payload: initialWorkflow.data.steps });
      }
    }
  }, [initialWorkflow]);

  return (
    <WorkflowContext.Provider value={{ state, dispatch }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export default WorkflowProvider;
