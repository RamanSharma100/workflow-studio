import { useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';

import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';

import { NodeTree } from './canvas/NodeTree';
import useWorkflow from '@/hooks/useWorkflow';
import { WorkflowService } from '@/services/workflow.service';

const WorkflowStudio = () => {
  const {
    state: {
      workflow: { steps: nodes },
      selectedStepId,
    },
    dispatch,
  } = useWorkflow();

  const canvasRef = useRef<HTMLDivElement | null>(null);

  const handleAddChild = async (parentId: string) => {
    const newStep: WorkflowStep = WorkflowStepSchema.parse({
      id: uuidv4(),
      action: 'none',
      domain: 'terminal',
      config: {},
      onFail: 'stop',
      app: 'none',
      position: {
        x: 0,
        y: 0,
      },
      title: 'New Step',
      children: [],
      parentId: parentId,
    });

    await WorkflowService.addStep(newStep, nodes, dispatch);
  };

  const handleDeleteChild = async (id: string) => {
    await WorkflowService.deleteStep(id, nodes, dispatch);
  };

  const handleCanvasClick = (event: React.MouseEvent) => {
    const propertiesBar = document.querySelector('[data-properties-bar]');
    if (propertiesBar && propertiesBar.contains(event.target as Node)) {
      return;
    }

    const clickedNode = (event.target as Element).closest('[data-node]');
    if (clickedNode) {
      return;
    }

    if (selectedStepId) {
      dispatch({
        type: 'SET_SELECTED_STEP',
        payload: null,
      });
    }
  };

  return (
    <div
      className="container relative w-full h-full overflow-y-auto pb-20"
      ref={canvasRef}
      onClick={handleCanvasClick}>
      <div className="relative w-full h-full gap-10 flex flex-col items-center pt-20 mb-20">
        {nodes.map((node: WorkflowStep) => (
          <NodeTree
            key={node.id}
            node={node}
            onAddChild={handleAddChild}
            onDeleteChild={handleDeleteChild}
          />
        ))}
      </div>
    </div>
  );
};

export default WorkflowStudio;
