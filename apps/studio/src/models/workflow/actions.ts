import { z } from 'zod';

const WorkflowWebAction = z.enum([
  'open',
  'navigate',
  'waitForSelector',
  'click',
  'type',
  'evaluate',
  'click',
  'type',
  'evaluate',
  'screenshot',
  'close',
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
const WorkflowUtilityAction = z.enum(['delay', 'setVar', 'assert']);

export const WorkflowActions = {
  web: WorkflowWebAction,
  os: WorkflowOsAction,
  utility: WorkflowUtilityAction,
};

export const WorkflowActionsEnumValues = {
  web: WorkflowWebAction.options,
  os: WorkflowOsAction.options,
  utility: WorkflowUtilityAction.options,
};
