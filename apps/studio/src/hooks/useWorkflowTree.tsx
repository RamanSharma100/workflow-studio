import { useState } from 'react';
import { nanoid } from 'nanoid';

import type { WorkflowStep } from '../types/workflow';

export const useWorkflowTree = () => {
  const [nodes, setNodes] = useState<WorkflowStep[]>([]);

  const addNode = (
    parentId: string | null,
    stepData: Omit<WorkflowStep, 'id'>
  ) => {
    const newNode: WorkflowStep = {
      ...stepData,
      id: nanoid(),
      children: [],
    };

    if (!parentId) {
      setNodes((prev) => [...prev, newNode]);
    } else {
      const updated = insertNode(nodes, parentId, newNode);
      setNodes(updated);
    }
  };

  return {
    nodes,
    addNode,
  };
};

const insertNode = (
  tree: WorkflowStep[],
  parentId: string,
  newNode: WorkflowStep
): WorkflowStep[] => {
  return tree.map((node) => {
    if (node.id === parentId) {
      const children = node.children ?? [];
      return { ...node, children: [...children, newNode] };
    } else if (node.children) {
      return {
        ...node,
        children: insertNode(node.children, parentId, newNode),
      };
    }
    return node;
  });
};
