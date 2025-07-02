import { useState } from 'react';
import type { WorkflowStep } from '../types/workflow';
import { nanoid } from 'nanoid';

// You can swap nanoid with your own ID generator if needed
// npm install nanoid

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
      // Add as root node
      setNodes((prev) => [...prev, newNode]);
    } else {
      // Add as child to a parent node
      const updated = insertNode(nodes, parentId, newNode);
      setNodes(updated);
    }
  };

  return {
    nodes,
    addNode,
  };
};

// 🔁 Recursive insert logic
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
