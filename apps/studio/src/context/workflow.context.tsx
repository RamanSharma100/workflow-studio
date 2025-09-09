import { useReducer, type ReactNode } from 'react';
import type { FlowAction, FlowState } from '../types/flowstate';
import { v4 as uuidv4 } from 'uuid';
import { WorkflowContext } from './contexts';
import { exampleWorkflow } from '@/data/workflow';
import { type Workflow, type WorkflowStep } from '@/models/workflow';

const steps: WorkflowStep[] = [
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
  ...exampleWorkflow.steps.map((step) => ({
    ...step,
    position: { x: 0, y: 0 },
    children: [],
  })),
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

const initialState: FlowState = {
  workflow: {
    ...exampleWorkflow,
    steps,
  } as Workflow,
  selectedStepId: null,
  // edges: [
  //   {
  //     id: uuidv4(),
  //     source: steps[0].id,
  //     target: steps[1].id,
  //   },
  // ],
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

    case 'SET_SELECTED_STEP':
      return { ...state, selectedStepId: action.payload };

    // case 'ADD_EDGE':
    //   return {
    //     ...state,
    //     edges: [...state.edges, { ...action.payload, id: uuidv4() }],
    //   };

    // case 'REMOVE_EDGE':
    //   return {
    //     ...state,
    //     edges: state.edges.filter((e) => e.id !== action.payload),
    //   };

    default:
      return state;
  }
};

const WorkflowProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  return (
    <WorkflowContext.Provider value={{ state, dispatch }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export default WorkflowProvider;
