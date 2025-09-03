import { z } from 'zod';

export const WorkflowBrowserApp = z.enum([
  'chrome',
  'firefox',
  'safari',
  'edge',
  'brave',
]);

export const WorkflowConfigs = {
  WebOpen: z.object({
    browser: WorkflowBrowserApp,
    headless: z.boolean().default(true),
  }),
  WebNavigate: z.object({ url: z.string().url() }),
  WebWaitForSelector: z.object({
    selector: z.string().min(1),
    timeoutMs: z.number().int().positive().max(120_000).default(15000),
  }),
  WebClick: z.object({ selector: z.string().min(1) }),
  WebType: z.object({
    selector: z.string().min(1),
    text: z.string(),
    clear: z.boolean().default(true),
  }),
  WebEvaluate: z.object({
    script: z.string().min(1),
    args: z.array(z.unknown()).optional(),
    saveAs: z.string().min(1).default('value'),
  }),
  WebScreenshot: z.object({
    fullPage: z.boolean().default(false),
    saveAs: z.string().min(1).default('screenshot'),
  }),
  WebClose: z.object({}),
  OSOpenApp: z.object({
    app: z.string().min(1),
    args: z.array(z.string()).default([]),
  }),
  OSFocusApp: z.object({ title: z.string().min(1) }),
  OSRunCmd: z.object({
    command: z.string().min(1),
    args: z.array(z.string()).default([]),
  }),
  OSTypeText: z.object({ text: z.string().min(1) }),
  OSKeyPress: z.object({ keys: z.array(z.string().min(1)).min(1) }),
  OSMouseClick: z.object({
    x: z.number().int(),
    y: z.number().int(),
    button: z.enum(['left', 'right', 'middle']).default('left'),
  }),
  OSWait: z.object({ ms: z.number().int().nonnegative().default(1000) }),
  UtilDelay: z.object({ ms: z.number().int().nonnegative().default(500) }),
  UtilSetVar: z.object({ name: z.string().min(1), value: z.unknown() }),
  UtilAssert: z.object({
    expression: z.string().min(1),
    message: z.string().optional(),
  }),
};
