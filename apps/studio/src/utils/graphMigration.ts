import { v4 as uuidv4 } from 'uuid';
import {
  FlowEdgeSchema,
  WorkflowTerminalDomainSchema,
  type FlowEdge,
  type WorkflowStep,
} from '@/models/workflow';

export interface GraphData {
  steps: WorkflowStep[];
  edges: FlowEdge[];
}

const createTerminalStep = (
  title: 'Start' | 'End',
  position: { x: number; y: number },
  id: string = uuidv4(),
): WorkflowStep => ({
  ...WorkflowTerminalDomainSchema.parse({
    id,
    title,
    domain: 'terminal',
    action: 'none',
    app: 'none',
    config: {},
    position,
    onFail: 'stop',
    status: 'idle',
  }),
  children: [],
});

const createSmoothEdge = (
  source: string,
  target: string,
  extra?: Partial<FlowEdge>,
): FlowEdge =>
  FlowEdgeSchema.parse({
    id: extra?.id || `e-${source}-${target}`,
    source,
    target,
    type: 'smoothstep',
    animated: false,
    ...extra,
  });

const isStartStep = (step: WorkflowStep) =>
  step.domain === 'terminal' && step.title === 'Start';

const isEndStep = (step: WorkflowStep) =>
  step.domain === 'terminal' && step.title === 'End';

const findGraphBoundaries = (
  steps: WorkflowStep[],
  edges: FlowEdge[],
): { roots: WorkflowStep[]; leaves: WorkflowStep[] } => {
  if (steps.length === 0) return { roots: [], leaves: [] };

  const stepIds = new Set(steps.map((s) => s.id));
  const inDegree = new Map<string, number>();
  const outDegree = new Map<string, number>();
  steps.forEach((s) => {
    inDegree.set(s.id, 0);
    outDegree.set(s.id, 0);
  });

  edges.forEach((e) => {
    if (stepIds.has(e.source) && stepIds.has(e.target)) {
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
      outDegree.set(e.source, (outDegree.get(e.source) || 0) + 1);
    }
  });

  const roots = steps.filter((s) => (inDegree.get(s.id) || 0) === 0);
  const leaves = steps.filter((s) => (outDegree.get(s.id) || 0) === 0);

  return {
    roots: roots.length > 0 ? roots : [steps[0]],
    leaves: leaves.length > 0 ? leaves : [steps[steps.length - 1]],
  };
};

/**
 * Ensures every workflow graph has Start and End terminal boundary nodes
 * wired to the graph roots and leaves.
 */
export const ensureTerminalBounds = (
  steps: WorkflowStep[],
  edges: FlowEdge[],
): GraphData => {
  const existingStart = steps.find(isStartStep);
  const existingEnd = steps.find(isEndStep);

  if (existingStart && existingEnd) {
    return { steps, edges };
  }

  const nextSteps = [...steps];
  const nextEdges = [...edges];
  const edgeKeys = new Set(
    nextEdges.map((e) => `${e.source}->${e.target}:${e.sourceHandle || ''}`),
  );

  const pushEdge = (source: string, target: string) => {
    const key = `${source}->${target}:`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    nextEdges.push(createSmoothEdge(source, target));
  };

  const functionalSteps = nextSteps.filter(
    (s) => !isStartStep(s) && !isEndStep(s),
  );

  if (functionalSteps.length === 0) {
    const startNode =
      existingStart || createTerminalStep('Start', { x: 250, y: 50 });
    const endNode = existingEnd || createTerminalStep('End', { x: 250, y: 250 });
    if (!existingStart) nextSteps.unshift(startNode);
    if (!existingEnd) nextSteps.push(endNode);
    pushEdge(startNode.id, endNode.id);
    return {
      steps: autoLayoutGraph(nextSteps, nextEdges),
      edges: nextEdges,
    };
  }

  const { roots, leaves } = findGraphBoundaries(functionalSteps, nextEdges);

  const startNode =
    existingStart || createTerminalStep('Start', { x: 250, y: 50 });
  if (!existingStart) {
    nextSteps.unshift(startNode);
    roots.forEach((root) => pushEdge(startNode.id, root.id));
  }

  const endNode = existingEnd || createTerminalStep('End', { x: 250, y: 250 });
  if (!existingEnd) {
    nextSteps.push(endNode);
    leaves.forEach((leaf) => pushEdge(leaf.id, endNode.id));
  }

  return {
    steps: autoLayoutGraph(nextSteps, nextEdges),
    edges: nextEdges,
  };
};

const flattenStepsAndEdges = (
  rawSteps: WorkflowStep[],
  existingEdges: FlowEdge[] = [],
): GraphData => {
  // Check if steps already appear to be flat and edges exist
  const hasNestedChildren = rawSteps.some(
    (s) => s.children && s.children.length > 0,
  );

  if (!hasNestedChildren && existingEdges && existingEdges.length > 0) {
    const stepsWithPos = ensurePositions(rawSteps, existingEdges);
    return { steps: stepsWithPos, edges: existingEdges };
  }

  const flattenedSteps: WorkflowStep[] = [];
  const generatedEdges: FlowEdge[] = [];
  const edgeSet = new Set<string>();

  const addEdge = (
    source: string,
    target: string,
    sourceHandle?: string,
    targetHandle?: string,
    label?: string,
  ) => {
    const edgeKey = `${source}->${target}:${sourceHandle || ''}`;
    if (!edgeSet.has(edgeKey)) {
      edgeSet.add(edgeKey);
      generatedEdges.push(
        createSmoothEdge(source, target, {
          id: `e-${source}-${target}-${Math.random().toString(36).substr(2, 5)}`,
          sourceHandle: sourceHandle || undefined,
          targetHandle: targetHandle || undefined,
          label,
        }),
      );
    }
  };

  const walkTree = (
    step: WorkflowStep,
    parentId?: string,
    branchInfo?: { handle?: string; label?: string },
  ) => {
    const { children, ...rest } = step;
    const cleanStep: WorkflowStep = {
      ...rest,
      children: [],
      parentId: parentId || step.parentId,
    };

    flattenedSteps.push(cleanStep);

    if (parentId) {
      addEdge(
        parentId,
        step.id,
        branchInfo?.handle,
        undefined,
        branchInfo?.label,
      );
    }

    if (children && children.length > 0) {
      if (step.action === 'if') {
        children.forEach((child: WorkflowStep, index: number) => {
          const isTrue = index === 0;
          walkTree(child, step.id, {
            handle: isTrue ? 'true' : 'false',
            label: isTrue ? 'True' : 'False',
          });
        });
      } else if (step.action === 'loop') {
        children.forEach((child: WorkflowStep, index: number) => {
          if (index === 0) {
            walkTree(child, step.id, {
              handle: 'loop-body',
              label: 'Loop',
            });
          } else {
            walkTree(child, children[index - 1].id);
          }
        });
      } else {
        children.forEach((child: WorkflowStep) => {
          walkTree(child, step.id);
        });
      }
    }
  };

  if (rawSteps.length > 1 && !hasNestedChildren) {
    for (let i = 0; i < rawSteps.length; i++) {
      flattenedSteps.push({ ...rawSteps[i], children: [] });
      if (i > 0) {
        addEdge(rawSteps[i - 1].id, rawSteps[i].id);
      }
    }
  } else {
    rawSteps.forEach((rootStep, idx) => {
      const explicitParent =
        rootStep.parentId && rawSteps.some((s) => s.id === rootStep.parentId)
          ? rootStep.parentId
          : idx > 0
            ? rawSteps[idx - 1].id
            : undefined;
      walkTree(rootStep, explicitParent);
    });
  }

  if (existingEdges && existingEdges.length > 0) {
    existingEdges.forEach((e) => {
      const edgeKey = `${e.source}->${e.target}:${e.sourceHandle || ''}`;
      if (!edgeSet.has(edgeKey)) {
        edgeSet.add(edgeKey);
        generatedEdges.push(e);
      }
    });
  }

  return {
    steps: autoLayoutGraph(flattenedSteps, generatedEdges),
    edges: generatedEdges,
  };
};

/**
 * Traverses a nested tree structure and flattens it into steps and edges.
 * Also calculates clean DAG positions and guarantees Start/End terminal bounds.
 */
export const treeToGraph = (
  rawSteps: WorkflowStep[] = [],
  existingEdges: FlowEdge[] = [],
): GraphData => {
  if (!rawSteps || rawSteps.length === 0) {
    const startNode = createTerminalStep('Start', { x: 250, y: 50 });
    const endNode = createTerminalStep('End', { x: 250, y: 250 });
    return {
      steps: [startNode, endNode],
      edges: [createSmoothEdge(startNode.id, endNode.id)],
    };
  }

  const graph = flattenStepsAndEdges(rawSteps, existingEdges);
  return ensureTerminalBounds(graph.steps, graph.edges);
};

/**
 * Splices newly generated steps into an existing graph before its End node.
 */
export const appendGraphSteps = (
  existingSteps: WorkflowStep[],
  existingEdges: FlowEdge[],
  newRawSteps: WorkflowStep[],
): GraphData => {
  const cleanNew = newRawSteps.filter((s) => !isStartStep(s) && !isEndStep(s));
  if (cleanNew.length === 0) {
    return ensureTerminalBounds(existingSteps, existingEdges);
  }

  const base = ensureTerminalBounds(existingSteps, existingEdges);
  const sub = flattenStepsAndEdges(cleanNew, []);

  const endNode = base.steps.find(isEndStep)!;
  const incomingToEnd = base.edges.filter((e) => e.target === endNode.id);
  const keptEdges = base.edges.filter((e) => e.target !== endNode.id);

  const { roots: subRoots, leaves: subLeaves } = findGraphBoundaries(
    sub.steps,
    sub.edges,
  );

  const bridgeEdges: FlowEdge[] = [];
  const tailSources =
    incomingToEnd.length > 0
      ? incomingToEnd.map((e) => e.source)
      : [base.steps.find(isStartStep)!.id];

  tailSources.forEach((srcId) => {
    subRoots.forEach((root) => {
      bridgeEdges.push(createSmoothEdge(srcId, root.id));
    });
  });

  subLeaves.forEach((leaf) => {
    bridgeEdges.push(createSmoothEdge(leaf.id, endNode.id));
  });

  const mergedSteps = [
    ...base.steps.filter((s) => s.id !== endNode.id),
    ...sub.steps,
    endNode,
  ];
  const mergedEdges = [...keptEdges, ...sub.edges, ...bridgeEdges];

  return {
    steps: autoLayoutGraph(mergedSteps, mergedEdges),
    edges: mergedEdges,
  };
};

/**
 * Automatically calculates positions for nodes using a layered DAG layout.
 */
export const autoLayoutGraph = (
  steps: WorkflowStep[],
  edges: FlowEdge[],
  direction: 'TB' | 'LR' = 'TB',
): WorkflowStep[] => {
  if (!steps || steps.length === 0) return [];

  // Build adjacency list & in-degrees
  const childrenMap = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  const stepMap = new Map<string, WorkflowStep>();

  steps.forEach((step) => {
    stepMap.set(step.id, step);
    childrenMap.set(step.id, []);
    inDegree.set(step.id, 0);
  });

  edges.forEach((edge) => {
    if (childrenMap.has(edge.source)) {
      childrenMap.get(edge.source)!.push(edge.target);
    }
    if (inDegree.has(edge.target)) {
      inDegree.set(edge.target, (inDegree.get(edge.target) || 0) + 1);
    }
  });

  // Identify root nodes (nodes with in-degree 0 or Start node)
  const rootIds = steps
    .filter((s) => (inDegree.get(s.id) || 0) === 0 || s.title === 'Start')
    .map((s) => s.id);

  // If no root found (e.g. cycles), fallback to first node
  if (rootIds.length === 0 && steps.length > 0) {
    rootIds.push(steps[0].id);
  }

  // Assign layers / ranks via BFS
  const nodeLevels = new Map<string, number>();
  const queue: { id: string; level: number }[] = rootIds.map((id) => ({
    id,
    level: 0,
  }));
  const visited = new Set<string>();

  while (queue.length > 0) {
    const { id, level } = queue.shift()!;
    if (visited.has(id)) {
      // If already visited, take max level
      const currentLevel = nodeLevels.get(id) || 0;
      if (level > currentLevel) {
        nodeLevels.set(id, level);
      }
      continue;
    }
    visited.add(id);
    nodeLevels.set(id, level);

    const children = childrenMap.get(id) || [];
    children.forEach((childId) => {
      queue.push({ id: childId, level: level + 1 });
    });
  }

  // Assign remaining unvisited nodes
  steps.forEach((step, idx) => {
    if (!nodeLevels.has(step.id)) {
      nodeLevels.set(step.id, idx);
    }
  });

  // Group nodes by level
  const levels = new Map<number, string[]>();
  nodeLevels.forEach((level, id) => {
    if (!levels.has(level)) {
      levels.set(level, []);
    }
    levels.get(level)!.push(id);
  });

  const nodeWidth = 300;
  const nodeHeight = 120;
  const gapX = 80;
  const gapY = 100;

  const positions = new Map<string, { x: number; y: number }>();

  // Center nodes horizontally per level
  const maxNodesInAnyLevel = Math.max(
    ...Array.from(levels.values()).map((arr) => arr.length),
    1,
  );
  const totalCanvasWidth = maxNodesInAnyLevel * (nodeWidth + gapX);

  levels.forEach((nodeIds, level) => {
    const count = nodeIds.length;
    const levelWidth = count * nodeWidth + (count - 1) * gapX;
    const startX = Math.max(50, (totalCanvasWidth - levelWidth) / 2 + 50);

    nodeIds.forEach((id, index) => {
      if (direction === 'TB') {
        const x = startX + index * (nodeWidth + gapX);
        const y = 50 + level * (nodeHeight + gapY);
        positions.set(id, { x: Math.round(x), y: Math.round(y) });
      } else {
        const x = 50 + level * (nodeWidth + gapX);
        const y = startX + index * (nodeHeight + gapY);
        positions.set(id, { x: Math.round(x), y: Math.round(y) });
      }
    });
  });

  return steps.map((step) => {
    const pos = positions.get(step.id) || step.position || { x: 250, y: 50 };
    return {
      ...step,
      position: pos,
    };
  });
};

/**
 * Ensures that all steps have a valid position coordinate.
 */
const ensurePositions = (
  steps: WorkflowStep[],
  edges: FlowEdge[],
): WorkflowStep[] => {
  const hasZeroPositions = steps.every(
    (s) => !s.position || (s.position.x === 0 && s.position.y === 0),
  );

  if (hasZeroPositions) {
    return autoLayoutGraph(steps, edges);
  }

  return steps.map((step, index) => ({
    ...step,
    position: step.position || { x: 250, y: 50 + index * 160 },
  }));
};

/**
 * Converts a graph of steps and edges into an ordered execution list (topological sort).
 * This enables the backend runner to execute nodes sequentially in graph order.
 */
export const graphToExecutionSteps = (
  steps: WorkflowStep[],
  edges: FlowEdge[],
): WorkflowStep[] => {
  if (!steps || steps.length === 0) return [];

  const stepMap = new Map<string, WorkflowStep>();
  steps.forEach((s) => stepMap.set(s.id, { ...s }));

  // Collect nested body subgraphs for loop/if nodes (edges with loop-body / true / false handles)
  const nestedOwnerMap = new Map<string, string>();
  const bodyRootEdges = edges.filter(
    (e) =>
      e.sourceHandle === 'loop-body' ||
      e.sourceHandle === 'true' ||
      e.sourceHandle === 'false',
  );

  const outerEdges = edges.filter((e) => !bodyRootEdges.includes(e));

  const collectSubgraph = (startId: string, ownerId: string): WorkflowStep[] => {
    const collected: WorkflowStep[] = [];
    const seen = new Set<string>();
    const q = [startId];
    while (q.length > 0) {
      const id = q.shift()!;
      if (seen.has(id) || id === ownerId) continue;
      seen.add(id);
      nestedOwnerMap.set(id, ownerId);
      const node = stepMap.get(id);
      if (node) collected.push(node);
      outerEdges
        .filter((e) => e.source === id)
        .forEach((e) => {
          const targetNode = stepMap.get(e.target);
          if (targetNode && targetNode.title !== 'End') {
            q.push(e.target);
          }
        });
    }
    return collected;
  };

  for (const bodyEdge of bodyRootEdges) {
    const owner = stepMap.get(bodyEdge.source);
    if (!owner) continue;
    const bodySteps = collectSubgraph(bodyEdge.target, owner.id);
    if (bodySteps.length > 0) {
      owner.children = [...(owner.children || []), ...bodySteps];
    }
  }

  // Build adjacency list and in-degree for outer execution flow
  const adjacency = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  steps.forEach((s) => {
    if (nestedOwnerMap.has(s.id)) return;
    adjacency.set(s.id, []);
    inDegree.set(s.id, 0);
  });

  outerEdges.forEach((e) => {
    if (nestedOwnerMap.has(e.source) || nestedOwnerMap.has(e.target)) return;
    if (adjacency.has(e.source) && inDegree.has(e.target)) {
      adjacency.get(e.source)!.push(e.target);
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }
  });

  // Priority queue: start with Start node or lowest in-degree
  const startNode = steps.find((s) => s.title === 'Start');
  const queue: string[] = [];

  if (startNode && !nestedOwnerMap.has(startNode.id)) {
    queue.push(startNode.id);
  }

  steps.forEach((s) => {
    if (
      !nestedOwnerMap.has(s.id) &&
      inDegree.get(s.id) === 0 &&
      (!startNode || s.id !== startNode.id)
    ) {
      queue.push(s.id);
    }
  });

  const sortedIds: string[] = [];
  const visited = new Set<string>();

  while (queue.length > 0) {
    const currentId = queue.shift()!;
    if (visited.has(currentId)) continue;
    visited.add(currentId);
    sortedIds.push(currentId);

    const neighbors = adjacency.get(currentId) || [];
    for (const neighbor of neighbors) {
      const currentIn = inDegree.get(neighbor) || 0;
      const nextIn = Math.max(0, currentIn - 1);
      inDegree.set(neighbor, nextIn);
      if (nextIn === 0 && !visited.has(neighbor)) {
        queue.push(neighbor);
      }
    }
  }

  // Add any remaining unconnected/cyclic outer nodes
  steps.forEach((s) => {
    if (!nestedOwnerMap.has(s.id) && !visited.has(s.id)) {
      sortedIds.push(s.id);
    }
  });

  return sortedIds.map((id) => stepMap.get(id)!).filter(Boolean);
};
