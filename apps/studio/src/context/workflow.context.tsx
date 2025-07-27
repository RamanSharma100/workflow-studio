import {
  createContext,
  useReducer,
  type ReactNode,
  type Dispatch,
} from 'react';
import type { FlowAction, FlowState } from '../types/flowstate';
import { v4 as uuidv4 } from 'uuid';
import type { WorkflowStep } from '../types/workflow';

const steps: FlowState['steps'] = [
  {
    id: uuidv4(),
    type: 'root',
    app: 'none',
    props: {
      position: {
        x: 0,
        y: 0,
      },
    },
    title: '',
    children: [],
  },
  {
    id: uuidv4(),
    type: 'end',
    app: 'none',
    props: {
      position: {
        x: 0,
        y: 0,
      },
    },
    title: '',
    children: [],
  },
];

const initialState: FlowState = {
  steps,
  selectedStepId: null,
  edges: [
    {
      id: uuidv4(),
      source: steps[0].id,
      target: steps[1].id,
    },
  ],
};

const reducer = (state: FlowState, action: FlowAction): FlowState => {
  switch (action.type) {
    case 'ADD_STEP':
    case 'UPDATE_STEP':
    case 'REMOVE_STEP':
      return {
        ...state,
        steps: action.payload,
      };

    case 'SET_SELECTED_STEP':
      return { ...state, selectedStepId: action.payload };

    case 'ADD_EDGE':
      return {
        ...state,
        edges: [...state.edges, { ...action.payload, id: uuidv4() }],
      };

    case 'REMOVE_EDGE':
      return {
        ...state,
        edges: state.edges.filter((e) => e.id !== action.payload),
      };

    default:
      return state;
  }
};

export const WorkflowContext = createContext<{
  state: FlowState;
  dispatch: Dispatch<FlowAction>;
} | null>(null);

const WorkflowProvider = ({ children }: { children: ReactNode }) => {
  const [state, dispatch] = useReducer(reducer, initialState);

  return (
    <WorkflowContext.Provider value={{ state, dispatch }}>
      {children}
    </WorkflowContext.Provider>
  );
};

export default WorkflowProvider;
