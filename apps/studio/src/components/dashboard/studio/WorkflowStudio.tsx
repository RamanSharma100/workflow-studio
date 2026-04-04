import { useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';

import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';

import { NodeTree } from './canvas/NodeTree';
import useWorkflow from '@/hooks/useWorkflow';
import { WorkflowService } from '@/services/workflow.service';
import { TreeArrayHelpers } from '@/utils';

const WorkflowStudio = () => {
  const {
    state: {
      workflow: { steps: nodes, id: workflowId },
      selectedStepId,
    },
    dispatch,
  } = useWorkflow();

  const canvasRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to real-time status updates from the Runner via API SSE
  useEffect(() => {
    const sse = new EventSource('http://localhost:8080/api/studio/stream');

    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        // Only update if it belongs to this workflow
        if (data.workflow_id === workflowId) {
          const updatedNodes = TreeArrayHelpers.updateNodeProperty(
            nodes,
            data.step_id,
            'status',
            data.status
          );
          dispatch({ type: 'UPDATE_STEP', payload: updatedNodes });
        }
      } catch (err) {
        console.error('Failed to parse SSE step status:', err);
      }
    };

    sse.addEventListener('connected', (_e) => {
       console.log("🟢 [Studio SSE] Connected to Go API Status Stream");
    });


    return () => sse.close();
  }, [workflowId, nodes, dispatch]);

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

  const handleDropOnNode = async (parentId: string, data: string) => {
    const [type, category] = data.split('_');
    if (!type || !category) return;

    const newStep: WorkflowStep = WorkflowStepSchema.parse({
      id: uuidv4(),
      domain: category,
      action: type,
      title: `${type.charAt(0).toUpperCase() + type.slice(1)} (${category})`,
      config: {},
      onFail: 'stop',
      app: category === 'web' ? 'web' : (category === 'os' ? 'os' : 'none'),
      position: { x: 0, y: 0 },
      status: 'idle',
      parentId: parentId,
      children: [],
    });

    await WorkflowService.addStep(newStep, nodes, dispatch);
  };

  const handleDrop = async (event: React.DragEvent) => {
    event.preventDefault();
    const data = event.dataTransfer.getData('text/plain');
    if (!data) return;

    // If dropped on empty canvas, we ignore or add to root (if appropriate)
    // But in this tree, everything should be attached to something.
    // For now, let's keep it as root if needed (though start/end usually cover it)
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  return (
    <div
      className="relative w-full h-full overflow-y-auto no-scrollbar flex flex-col items-center py-10 gap-8"
      ref={canvasRef}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onClick={handleCanvasClick}>
      {nodes.map((node: WorkflowStep) => (
        <NodeTree
          key={node.id}
          node={node}
          onAddChild={handleAddChild}
          onDeleteChild={handleDeleteChild}
          onDropOnNode={handleDropOnNode}
        />
      ))}
    </div>
  );


};

export default WorkflowStudio;
