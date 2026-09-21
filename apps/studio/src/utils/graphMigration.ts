import { v4 as uuidv4 } from 'uuid';
import type { WorkflowStep, FlowEdge } from '@/models/workflow';

export interface GraphData {
  steps: WorkflowStep[];
  edges: FlowEdge[];
}

/**
 * Traverses a nested tree structure and flattens it into steps and edges.
 * Also calculates clean DAG positions for nodes that do not have positions.
 */
export const treeToGraph = (
  rawSteps: WorkflowStep[] = [],
  existingEdges: FlowEdge[] = [],
): GraphData => {
  if (!rawSteps || rawSteps.length === 0) {
    const startId = uuidv4();
    const endId = uuidv4();
    const defaultSteps: WorkflowStep[] = [
      {
        id: startId,
        title: 'Start',
        domain: 'terminal',
        action: 'none',
        app: 'none',
        config: {},
        position: { x: 250, y: 50 },
        onFail: 'stop',
        status: 'idle',
        children: [],
      },
      {
        id: endId,
        title: 'End',
        domain: 'terminal',
        action: 'none',
        app: 'none',
        config: { ms: 0 },
        position: { x: 250, y: 250 },
        onFail: 'stop',
        status: 'idle',
        children: [],
      },
    ];
    const defaultEdges: FlowEdge[] = [
      {
        id: `e-${startId}-${endId}`,
        source: startId,
        target: endId,
        type: 'smoothstep',
        animated: false,
      },
    ];
    return { steps: defaultSteps, edges: defaultEdges };
  }

  // Check if steps already appear to be flat and edges exist
  const hasNestedChildren = rawSteps.some(
    (s) => s.children && s.children.length > 0,
  );

  if (!hasNestedChildren && existingEdges && existingEdges.length > 0) {
    // Already in graph format. Ensure all have positions.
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
      generatedEdges.push({
        id: `e-${source}-${target}-${Math.random().toString(36).substr(2, 5)}`,
        source,
        target,
        sourceHandle: sourceHandle || undefined,
        targetHandle: targetHandle || undefined,
        type: 'smoothstep',
        animated: false,
        label,
      });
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
        // IF step: First child is TRUE branch, second child (if exists) is FALSE branch
        children.forEach((child: WorkflowStep, index: number) => {
          const isTrue = index === 0;
          walkTree(child, step.id, {
            handle: isTrue ? 'true' : 'false',
            label: isTrue ? 'True' : 'False',
          });
        });
      } else if (step.action === 'loop') {
        // Loop step: First child is loop-body
        children.forEach((child: WorkflowStep, index: number) => {
          const isBody = index === 0;
          walkTree(child, step.id, {
            handle: isBody ? 'loop-body' : 'loop-next',
            label: isBody ? 'Loop' : 'Next',
          });
        });
      } else {
        // Normal sequential children
        children.forEach((child: WorkflowStep) => {
          walkTree(child, step.id);
        });
      }
    }
  };

  // If top-level steps have parent-child connections sequentially
  if (rawSteps.length > 1 && !hasNestedChildren) {
    // Linear list of steps without children (like sample.json)
    for (let i = 0; i < rawSteps.length; i++) {
      flattenedSteps.push({ ...rawSteps[i], children: [] });
      if (i > 0) {
        addEdge(rawSteps[i - 1].id, rawSteps[i].id);
      }
    }
  } else {
    // Root nodes walk
    rawSteps.forEach((rootStep) => {
      walkTree(rootStep);
    });
  }

  // Combine with any existing valid edges
  if (existingEdges && existingEdges.length > 0) {
    existingEdges.forEach((e) => {
      const edgeKey = `${e.source}->${e.target}:${e.sourceHandle || ''}`;
      if (!edgeSet.has(edgeKey)) {
        edgeSet.add(edgeKey);
        generatedEdges.push(e);
      }
    });
  }

  // Calculate layout positions
  const stepsWithPositions = autoLayoutGraph(flattenedSteps, generatedEdges);

  return {
    steps: stepsWithPositions,
    edges: generatedEdges,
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
  steps.forEach((s) => stepMap.set(s.id, s));

  // Build adjacency list and in-degree
  const adjacency = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  steps.forEach((s) => {
    adjacency.set(s.id, []);
    inDegree.set(s.id, 0);
  });

  edges.forEach((e) => {
    if (adjacency.has(e.source)) {
      adjacency.get(e.source)!.push(e.target);
    }
    if (inDegree.has(e.target)) {
      inDegree.set(e.target, (inDegree.get(e.target) || 0) + 1);
    }
  });

  // Priority queue: start with Start node or lowest in-degree
  const startNode = steps.find((s) => s.title === 'Start');
  const queue: string[] = [];

  if (startNode) {
    queue.push(startNode.id);
  }

  steps.forEach((s) => {
    if (inDegree.get(s.id) === 0 && (!startNode || s.id !== startNode.id)) {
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

  // Add any remaining unconnected/cyclic nodes
  steps.forEach((s) => {
    if (!visited.has(s.id)) {
      sortedIds.push(s.id);
    }
  });

  return sortedIds.map((id) => stepMap.get(id)!).filter(Boolean);
};
