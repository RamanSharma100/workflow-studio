import { z } from 'zod';
import { WorkflowActions } from './actions';
import { WorkflowConfigs } from './config';

export const WorkflowOSType = z.enum(['windows', 'mac', 'linux']);

const defaultWorkflowOS = (() => {
  if (typeof window === 'undefined') return 'linux';

  const userAgent = window.navigator.userAgent.toLowerCase();
  if (userAgent.includes('windows')) return 'windows';
  if (userAgent.includes('mac')) return 'mac';
  return 'linux';
})();

const WorkflowBaseStepSchema = z.object({
  id: z.string().uuid().describe('Unique identifier for the step'),
  title: z.string().min(1).describe('Human-readable name for the node'),
  position: z.object({ x: z.number(), y: z.number() }).optional(),
  parentId: z.string().uuid().optional(),
  onFail: z
    .enum(['stop', 'continue'])
    .default('stop')
    .describe('Action on step failure'),
  status: z
    .enum(['idle', 'running', 'completed', 'failed'])
    .default('idle')
    .describe('Current execution state'),
});

export const WorkflowWebDomainSchema = WorkflowBaseStepSchema.extend({
  domain: z.literal('web'),
  action: WorkflowActions.web,
  app: z.literal('web').default('web'),
  browser: WorkflowConfigs.Browser.optional(),
  config: z
    .union([
      WorkflowConfigs.WebNavigate,
      WorkflowConfigs.WebClick,
      WorkflowConfigs.WebType,
      WorkflowConfigs.WebEvaluate,
      WorkflowConfigs.WebScreenshot,
      WorkflowConfigs.WebWaitForSelector,
      WorkflowConfigs.WebClose,
      WorkflowConfigs.WebScrape,
      WorkflowConfigs.WebKeyPress,
    ])
    .default({} as any),
}).strict();

export type WorkflowWebDomain = z.infer<typeof WorkflowWebDomainSchema>;

export const WorkflowOSDomainSchema = WorkflowBaseStepSchema.extend({
  domain: z.literal('os'),
  action: WorkflowActions.os,
  app: z.literal('os').default('os'),
  config: z
    .union([
      WorkflowConfigs.OSOpenApp,
      WorkflowConfigs.OSFocusApp,
      WorkflowConfigs.OSRunCmd,
      WorkflowConfigs.OSTypeText,
      WorkflowConfigs.OSKeyPress,
      WorkflowConfigs.OSMouseClick,
      WorkflowConfigs.OSWait,
    ])
    .default({} as any),
}).strict();

export type WorkflowOSDomain = z.infer<typeof WorkflowOSDomainSchema>;

export const WorkflowUtilityDomainSchema = WorkflowBaseStepSchema.extend({
  domain: z.literal('utility'),
  action: WorkflowActions.utility,
  config: z
    .union([
      WorkflowConfigs.UtilDelay,
      WorkflowConfigs.UtilSetVar,
      WorkflowConfigs.UtilAssert,
      WorkflowConfigs.UtilExportData,
    ])
    .default({} as any),
}).strict();

export type WorkflowUtilityDomain = z.infer<typeof WorkflowUtilityDomainSchema>;

export const WorkflowLogicDomainSchema = WorkflowBaseStepSchema.extend({
  domain: z.literal('logic'),
  action: WorkflowActions.logic,
  config: z
    .union([
      z.object({
        expression: z.string().min(1).describe('Boolean assertion expression'),
      }).strict(),
      z.object({
        loopType: z.enum(['times', 'while', 'forEach']).default('times'),
        times: z.number().int().nonnegative().default(3).optional(),
        expression: z.string().optional(),
        iterator: z.string().optional(),
        itemVar: z.string().default('item').optional(),
      }).strict(),
    ])
    .default({} as any),
}).strict();

export type WorkflowLogicDomain = z.infer<typeof WorkflowLogicDomainSchema>;

export const WorkflowTerminalDomainSchema = WorkflowBaseStepSchema.extend({
  domain: z.literal('terminal'),
  title: z.enum(['Start', 'End']).default('Start'),
  action: z.enum(['none', 'end']).default('none'),
  app: z.literal('none').default('none'),
  config: z.object({}).default({}),
  saveAs: z.string().optional(),
}).strict();

export type WorkflowTerminalDomain = z.infer<
  typeof WorkflowTerminalDomainSchema
>;

export const WorkflowStepSchema: z.ZodType<any> = z.lazy(() =>
  z.discriminatedUnion('domain', [
    WorkflowWebDomainSchema.extend({
      children: z.array(WorkflowStepSchema).default([]),
    }),
    WorkflowOSDomainSchema.extend({
      children: z.array(WorkflowStepSchema).default([]),
    }),
    WorkflowUtilityDomainSchema.extend({
      children: z.array(WorkflowStepSchema).default([]),
    }),
    WorkflowTerminalDomainSchema.extend({
      children: z.array(WorkflowStepSchema).default([]),
    }),
    WorkflowLogicDomainSchema.extend({
      children: z.array(WorkflowStepSchema).default([]),
    }),
  ]),
);

export type WorkflowStep = z.infer<typeof WorkflowStepSchema> & {
  children?: WorkflowStep[];
};

export const FlowEdgeSchema = z.object({
  id: z.string(),
  source: z.string(),
  target: z.string(),
  sourceHandle: z.string().nullable().optional(),
  targetHandle: z.string().nullable().optional(),
  type: z.string().optional(),
  animated: z.boolean().optional(),
  label: z.string().optional(),
  data: z.record(z.unknown()).optional(),
});

export type FlowEdge = z.infer<typeof FlowEdgeSchema>;

export const WorkflowSchema = z
  .object({
    id: z.string().uuid().describe('Unique identifier for the workflow'),
    name: z.string().min(1).max(100).describe('Name of the workflow'),
    description: z
      .string()
      .max(500)
      .optional()
      .describe('Brief summary of what this workflow does'),
    variables: z
      .record(z.unknown())
      .default({})
      .describe('Global variables available to all steps'),
    steps: z
      .array(WorkflowStepSchema)
      .min(1)
      .describe('Ordered list of steps to execute'),
    edges: z
      .array(FlowEdgeSchema)
      .default([])
      .optional()
      .describe('Explicit connections between steps in the workflow graph'),
    settings: z
      .object({
        execution: z
          .enum(['sequential', 'parallel'])
          .default('sequential')
          .describe('Order of step execution'),
        os: WorkflowOSType.default(defaultWorkflowOS as any).describe(
          'Target operating system for the runner',
        ),
        agentIds: z
          .array(z.string().uuid())
          .default([])
          .describe('Target execution agent IDs'),
        retry: z
          .object({
            count: z
              .number()
              .int()
              .nonnegative()
              .default(0)
              .describe('Number of times to retry failed steps'),
            delayMs: z
              .number()
              .int()
              .nonnegative()
              .default(0)
              .describe('Delay between retries in ms'),
          })
          .default({ count: 0, delayMs: 0 }),
      })
      .default({
        execution: 'sequential',
        os: 'linux',
        agentIds: [],
        retry: { count: 0, delayMs: 0 },
      }),
  })
  .strict();

export type Workflow = z.infer<typeof WorkflowSchema>;

