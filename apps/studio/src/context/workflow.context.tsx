import { useReducer, useEffect, type ReactNode } from 'react';
import type { FlowAction, FlowState } from '../types/flowstate';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowContext } from './contexts';
import { type Workflow, type WorkflowStep } from '@/models/workflow';
import { type WorkflowData } from '@/services/workflow.service';

const STORAGE_PREFIX = 'workflow-studio:workflow';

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
  const storageKey = workflowData?.id
    ? `${STORAGE_PREFIX}:${workflowData.id}`
    : null;

  if (typeof window !== 'undefined' && storageKey) {
    try {
      const stored = window.localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored) as FlowState;
        if (parsed?.workflow?.id === workflowData?.id) {
          return parsed;
        }
      }
    } catch (error) {
      console.warn(
        'Failed to restore workflow state from localStorage:',
        error,
      );
    }
  }

  return {
    workflow: {
      id: workflowData?.id || uuidv4(),
      name: workflowData?.name || 'Untitled Workflow',
      description: workflowData?.description || '',
      variables: {},
      steps: getInitialSteps(workflowData?.data?.steps),
      settings: {
        execution: 'sequential',
        os: 'linux',
        agentIds: workflowData?.data?.settings?.agentIds || [],
        retry: { count: 0, delayMs: 0 },
      },
    } as unknown as Workflow, // Keep as Workflow for components expecting it
    selectedStepId: null,
  };
};

const reducer = (state: FlowState, action: FlowAction): FlowState => {
  switch (action.type) {
    case 'ADD_STEP':
    case 'UPDATE_STEP':
    case 'REMOVE_STEP':
      return {
        ...state,
        workflow: { ...state.workflow, steps: action.payload },
      };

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
  // Use getInitialState directly instead of passing initialWorkflow so TS allows it and it creates fresh state
  const [state, dispatch] = useReducer(
    reducer,
    getInitialState(initialWorkflow),
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const storageKey = `${STORAGE_PREFIX}:${state.workflow.id}`;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(state));
    } catch (error) {
      console.warn('Failed to persist workflow state:', error);
    }
  }, [state]);

  // Update state if initialWorkflow changes on the fly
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWorkflow]);

  return (
    <WorkflowContext.Provider value={{ state, dispatch }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export default WorkflowProvider;
