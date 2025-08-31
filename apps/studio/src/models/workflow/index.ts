import { z } from 'zod';
import { WorkflowActions } from './actions';
import { WorkflowConfigs } from './config';

export const WorkflowBrowserApp = z.enum([
  'chrome',
  'firefox',
  'safari',
  'edge',
  'brave',
]);
export const WorkflowOSType = z.enum(['windows', 'mac', 'linux']);

export const WorkflowWebDomainSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).default(''),
  domain: z.literal('web'),
  action: WorkflowActions.web,
  app: z.literal('web'),
  config: z.union([
    WorkflowConfigs.WebOpen,
    WorkflowConfigs.WebNavigate,
    WorkflowConfigs.WebWaitForSelector,
    WorkflowConfigs.WebClick,
    WorkflowConfigs.WebType,
    WorkflowConfigs.WebEvaluate,
    WorkflowConfigs.WebScreenshot,
    WorkflowConfigs.WebClose,
  ]),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  parentId: z.string().optional(),
  onFail: z.enum(['stop', 'continue']).default('stop'),
  saveAs: z.string().optional(),
});

export const WorkflowOSDomainSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).default(''),
  domain: z.literal('os'),
  action: WorkflowActions.os,
  app: z.literal('os'),
  config: z.union([
    WorkflowConfigs.OSOpenApp,
    WorkflowConfigs.OSFocusApp,
    WorkflowConfigs.OSRunCmd,
    WorkflowConfigs.OSTypeText,
    WorkflowConfigs.OSKeyPress,
    WorkflowConfigs.OSMouseClick,
    WorkflowConfigs.OSWait,
  ]),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  parentId: z.string().optional(),
  onFail: z.enum(['stop', 'continue']).default('stop'),
  saveAs: z.string().optional(),
});

export const WorkflowUtilityDomainSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1).default(''),
  domain: z.literal('utility'),
  action: WorkflowActions.utility,
  app: z.literal('none'),
  config: z.union([
    WorkflowConfigs.UtilDelay,
    WorkflowConfigs.UtilSetVar,
    WorkflowConfigs.UtilAssert,
  ]),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  parentId: z.string().optional(),
  onFail: z.enum(['stop', 'continue']).default('stop'),
  saveAs: z.string().optional(),
});

export const WorkflowStepSchema = z.discriminatedUnion('domain', [
  WorkflowWebDomainSchema,
  WorkflowOSDomainSchema,
  WorkflowUtilityDomainSchema,
]);

export type WorkflowStep = z.infer<typeof WorkflowStepSchema>;

export const WorkflowSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  variables: z.record(z.unknown()).default({}),
  steps: z.array(WorkflowStepSchema).min(1),
  settings: z
    .object({
      execution: z.enum(['sequential']).default('sequential'),
      os: WorkflowOSType.default(
        process.platform === 'win32'
          ? 'windows'
          : process.platform === 'darwin'
          ? 'mac'
          : ('linux' as any)
      ),
      retry: z
        .object({
          count: z.number().int().nonnegative().default(0),
          delayMs: z.number().int().nonnegative().default(0),
        })
        .default({ count: 0, delayMs: 0 }),
    })
    .default({
      execution: 'sequential',
      os: 'linux',
      retry: { count: 0, delayMs: 0 },
    }),
});

export type Workflow = z.infer<typeof WorkflowSchema>;
