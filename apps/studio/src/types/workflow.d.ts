export type WorkflowType =
  | 'click'
  | 'fill'
  | 'wait'
  | 'group'
  | 'open'
  | 'root'
  | 'end'
  | 'empty';

export type WorkflowApps = 'browser' | 'input' | 'element' | 'none';

export type WorkflowStep = {
  id: string;
  type: WorkflowType;
  app: WorkflowApps;
  src?: 'chrome' | 'firefox' | 'safari';
  selector?: string;
  value?: string;
  time?: number;
  title?: string;
  children?: WorkflowStep[];
  props: {
    position: NodePosition;
  };
  parentId?: string;
  status?: 'idle' | 'running' | 'success' | 'failed' | '';
  remark?: string;
};

export type NodePosition = {
  x: number;
  y: number;
};
