import { z } from 'zod';

const WorkflowWebAction = z.enum([
  'open',
  'navigate',
  'waitForSelector',
  'click',
  'type',
  'evaluate',
  'screenshot',
  'close',
  'scrape',
  'keyPress',
]);
const WorkflowOsAction = z.enum([
  'open',
  'close',
  'focus',
  'runCommand',
  'type',
  'keyPress',
  'click',
  'wait',
]);
const WorkflowUtilityAction = z.enum(['delay', 'setVar', 'assert', 'exportData']);
const WorkflowLogicAction = z.enum(['if', 'loop']);

export const WorkflowActions = {
  web: WorkflowWebAction,
  os: WorkflowOsAction,
  utility: WorkflowUtilityAction,
  logic: WorkflowLogicAction,
};

export const WorkflowActionsEnumValues = {
  web: WorkflowWebAction.options,
  os: WorkflowOsAction.options,
  utility: WorkflowUtilityAction.options,
  logic: WorkflowLogicAction.options,
};
