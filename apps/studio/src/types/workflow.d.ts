export type WorkflowType = 'click' | 'input' | 'wait' | 'group';

export type WorkflowStep = {
  id: string;
  type: WorkflowType;
  selector?: string;
  value?: string;
  time?: number;
  children?: WorkflowStep[];
};
