import { useReducer, useEffect, type ReactNode } from 'react';
import type { FlowAction, FlowState, GraphSnapshot } from '../types/flowstate';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowContext } from './contexts';
import { type Workflow } from '@/models/workflow';
import { type WorkflowData } from '@/services/workflow.service';
import { TreeArrayHelpers, treeToGraph } from '@/utils';

const getInitialState = (workflowData?: WorkflowData): FlowState => {
  const dataObj = Array.isArray(workflowData?.data)
    ? workflowData.data[0]
    : workflowData?.data;

  const rawSteps = dataObj?.steps;
  const rawEdges = dataObj?.edges || [];
  const { steps, edges } = treeToGraph(rawSteps, rawEdges);

  const initialSnapshot: GraphSnapshot = { steps, edges };

  return {
    workflow: {
      id: workflowData?.id || uuidv4(),
      name: workflowData?.name || 'Untitled Workflow',
      description: workflowData?.description || '',
      variables: dataObj?.variables || {},
      steps,
      edges,
      settings: {
        execution: dataObj?.settings?.execution || 'sequential',
        os: dataObj?.settings?.os || 'linux',
        agentIds: dataObj?.settings?.agentIds || [],
        retry: dataObj?.settings?.retry || { count: 0, delayMs: 0 },
      },
    } as unknown as Workflow & { edges?: typeof edges },
    selectedStepId: null,
    screenshot: null,
    history: [initialSnapshot],
    historyIndex: 0,
    executionLogs: [],
    executionArtifacts: [],
    streamStatus: 'connecting',
  };
};

const reducer = (state: FlowState, action: FlowAction): FlowState => {
  switch (action.type) {
    case 'UPDATE_GRAPH': {
      const newSnapshot: GraphSnapshot = {
        steps: action.payload.steps,
        edges: action.payload.edges,
      };
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newSnapshot);

      return {
        ...state,
        workflow: {
          ...state.workflow,
          steps: action.payload.steps,
          edges: action.payload.edges,
        },
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'ADD_STEP':
    case 'UPDATE_STEP':
    case 'REMOVE_STEP': {
      const currentEdges = state.workflow.edges || [];
      const newSnapshot: GraphSnapshot = {
        steps: action.payload,
        edges: currentEdges,
      };
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newSnapshot);

      return {
        ...state,
        workflow: { ...state.workflow, steps: action.payload },
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'SET_EDGES': {
      const currentSteps = state.workflow.steps || [];
      const newSnapshot: GraphSnapshot = {
        steps: currentSteps,
        edges: action.payload,
      };
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newSnapshot);

      return {
        ...state,
        workflow: { ...state.workflow, edges: action.payload },
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'ADD_EDGE': {
      const currentEdges = state.workflow.edges || [];
      const updatedEdges = [...currentEdges, action.payload];
      const newSnapshot: GraphSnapshot = {
        steps: state.workflow.steps,
        edges: updatedEdges,
      };
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newSnapshot);

      return {
        ...state,
        workflow: { ...state.workflow, edges: updatedEdges },
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'REMOVE_EDGE': {
      const currentEdges = state.workflow.edges || [];
      const updatedEdges = currentEdges.filter((e) => e.id !== action.payload);
      const newSnapshot: GraphSnapshot = {
        steps: state.workflow.steps,
        edges: updatedEdges,
      };
      const newHistory = state.history.slice(0, state.historyIndex + 1);
      newHistory.push(newSnapshot);

      return {
        ...state,
        workflow: { ...state.workflow, edges: updatedEdges },
        history: newHistory,
        historyIndex: newHistory.length - 1,
      };
    }

    case 'UNDO': {
      if (state.historyIndex <= 0) return state;
      const prevIndex = state.historyIndex - 1;
      const prevSnapshot = state.history[prevIndex];
      return {
        ...state,
        workflow: {
          ...state.workflow,
          steps: prevSnapshot.steps,
          edges: prevSnapshot.edges,
        },
        historyIndex: prevIndex,
      };
    }

    case 'REDO': {
      if (state.historyIndex >= state.history.length - 1) return state;
      const nextIndex = state.historyIndex + 1;
      const nextSnapshot = state.history[nextIndex];
      return {
        ...state,
        workflow: {
          ...state.workflow,
          steps: nextSnapshot.steps,
          edges: nextSnapshot.edges,
        },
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
          edges: action.payload.edges || state.workflow.edges || [],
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

    case 'ADD_EXECUTION_ARTIFACT': {
      const existingIdx = state.executionArtifacts.findIndex(
        (a) =>
          a.stepId === action.payload.stepId &&
          a.filename === action.payload.filename,
      );
      const nextArtifacts = [...state.executionArtifacts];
      if (existingIdx >= 0) {
        nextArtifacts[existingIdx] = action.payload;
      } else {
        nextArtifacts.push(action.payload);
      }
      return { ...state, executionArtifacts: nextArtifacts };
    }

    case 'CLEAR_EXECUTION_ARTIFACTS':
      return { ...state, executionArtifacts: [] };

    case 'SET_STREAM_STATUS':
      return { ...state, streamStatus: action.payload };

    case 'RESET_STEP_STATUSES':
      return {
        ...state,
        screenshot: null,
        workflow: {
          ...state.workflow,
          steps: TreeArrayHelpers.resetStatuses(state.workflow.steps || []),
        },
      };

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
      const { steps, edges } = treeToGraph(
        initialWorkflow.data.steps,
        (initialWorkflow.data as any).edges || [],
      );

      dispatch({
        type: 'UPDATE_GRAPH',
        payload: { steps, edges },
      });
    }
  }, [initialWorkflow]);

  return (
    <WorkflowContext.Provider value={{ state, dispatch }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export default WorkflowProvider;

