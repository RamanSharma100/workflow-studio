import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';

const UuidSchema = z.string().uuid();

export const RawAIStepSchema: z.ZodType<Record<string, unknown>> = z.lazy(() =>
  z
    .object({
      id: z.string().optional(),
      parentId: z.string().nullable().optional(),
      title: z.string().optional(),
      domain: z.enum(['web', 'os', 'utility', 'logic', 'terminal']).optional(),
      action: z.string().optional(),
      app: z.enum(['web', 'os', 'none']).optional(),
      config: z.record(z.unknown()).optional(),
      position: z.object({ x: z.number(), y: z.number() }).optional(),
      onFail: z.enum(['stop', 'continue']).optional(),
      children: z.array(RawAIStepSchema).optional(),
    })
    .passthrough(),
);

export const AIChatResponseSchema = z
  .object({
    content: z.string().default('Generated automation steps!'),
    hasAction: z.boolean().default(false),
    steps: z.array(RawAIStepSchema).default([]),
    followUpQuestions: z.array(z.string()).default([]),
    needsClarification: z.boolean().default(false),
  })
  .passthrough();

export type ParsedAIChatResponse = z.infer<typeof AIChatResponseSchema>;

export type StepDiff = {
  totalNew: number;
  added: string[];
  modified: string[];
  removed: string[];
};

const isTerminalBoundaryStep = (step: Record<string, unknown>): boolean =>
  step.domain === 'terminal' &&
  (step.title === 'Start' || step.title === 'End');

const resolveStepApp = (
  app: unknown,
  domain: unknown,
): 'web' | 'os' | 'none' => {
  if (app === 'web' || app === 'os' || app === 'none') return app;
  if (domain === 'web') return 'web';
  if (domain === 'os') return 'os';
  return 'none';
};

/**
 * Validates raw AI chat API responses using Zod and falls back safely.
 */
export const parseAIChatResponse = (raw: unknown): ParsedAIChatResponse => {
  const parsed = AIChatResponseSchema.safeParse(raw);
  if (parsed.success) {
    return parsed.data;
  }
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >;
  return {
    content:
      typeof obj.content === 'string'
        ? obj.content
        : 'Generated automation steps!',
    hasAction: Boolean(obj.hasAction),
    steps: Array.isArray(obj.steps)
      ? (obj.steps as Record<string, unknown>[])
      : [],
    followUpQuestions: Array.isArray(obj.followUpQuestions)
      ? obj.followUpQuestions.filter((q): q is string => typeof q === 'string')
      : [],
    needsClarification: Boolean(obj.needsClarification),
  };
};

/**
 * Normalizes AI-generated steps (assigning valid UUIDs while preserving parentId links),
 * strips duplicate Start/End terminal bounds, and validates against WorkflowStepSchema.
 */
export const normalizeAndValidateAISteps = (
  rawSteps: unknown[],
): WorkflowStep[] => {
  const idMap = new Map<string, string>();

  const mapUuid = (raw?: string | null): string => {
    if (raw && UuidSchema.safeParse(raw).success) return raw;
    if (raw && idMap.has(raw)) return idMap.get(raw)!;
    const generated = uuidv4();
    if (raw) idMap.set(raw, generated);
    return generated;
  };

  const normalizeStep = (rawItem: unknown, idx: number): WorkflowStep | null => {
    const parsedRaw = RawAIStepSchema.safeParse(rawItem);
    if (!parsedRaw.success) return null;
    const stepData = parsedRaw.data;
    if (isTerminalBoundaryStep(stepData)) return null;

    const id = mapUuid(stepData.id as string | undefined);
    const parentId = stepData.parentId
      ? mapUuid(stepData.parentId as string)
      : undefined;

    const childrenRaw = Array.isArray(stepData.children)
      ? stepData.children
      : [];
    const normalizedChildren = childrenRaw
      .map((child, childIdx) => normalizeStep(child, childIdx))
      .filter((c): c is WorkflowStep => c !== null);

    const candidate = {
      ...stepData,
      id,
      parentId,
      title:
        typeof stepData.title === 'string' && stepData.title.trim().length > 0
          ? stepData.title.trim()
          : `${String(stepData.action || 'Step')} (${String(stepData.domain || 'web')})`,
      config: stepData.config || {},
      position: stepData.position || { x: 400, y: 120 + idx * 140 },
      children: normalizedChildren,
      onFail: stepData.onFail || 'stop',
      status: 'idle' as const,
      app: resolveStepApp(stepData.app, stepData.domain),
    };

    const validated = WorkflowStepSchema.safeParse(candidate);
    if (validated.success) {
      return validated.data as WorkflowStep;
    }

    return candidate as unknown as WorkflowStep;
  };

  return rawSteps
    .map((item, idx) => normalizeStep(item, idx))
    .filter((step): step is WorkflowStep => step !== null);
};

/**
 * Flattens nested step trees into a linear list for comparison or inspection.
 */
export const flattenSteps = (arr: WorkflowStep[]): WorkflowStep[] => {
  let res: WorkflowStep[] = [];
  if (!Array.isArray(arr)) return res;
  for (const item of arr) {
    res.push(item);
    if (item.children && item.children.length > 0) {
      res = res.concat(flattenSteps(item.children));
    }
  }
  return res;
};

/**
 * Computes added, modified, and removed step summaries between two workflow step lists.
 */
export const computeStepDiff = (
  oldSteps: WorkflowStep[],
  newSteps: WorkflowStep[],
): StepDiff => {
  const oldFlat = flattenSteps(oldSteps);
  const newFlat = flattenSteps(newSteps);

  const oldFlatMap = new Map(oldFlat.map((s) => [s.id || s.title, s]));
  const newFlatMap = new Map(newFlat.map((s) => [s.id || s.title, s]));

  const added: string[] = [];
  const modified: string[] = [];
  const removed: string[] = [];

  for (const step of newFlat) {
    const key = step.id || step.title;
    if (!oldFlatMap.has(key)) {
      added.push(`${step.title || step.action} (${step.domain || 'node'})`);
    } else {
      const prev = oldFlatMap.get(key);
      if (JSON.stringify(prev?.config) !== JSON.stringify(step.config)) {
        modified.push(`${step.title || step.action} (config updated)`);
      }
    }
  }

  for (const step of oldFlat) {
    const key = step.id || step.title;
    if (!newFlatMap.has(key)) {
      removed.push(`${step.title || step.action} (${step.domain || 'node'})`);
    }
  }

  return {
    totalNew: newFlat.length,
    added,
    modified,
    removed,
  };
};
