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

  useEffect(() => {
    const sse = new EventSource('http://localhost:8080/api/studio/stream');

    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (data.workflow_id === workflowId) {
          const updatedNodes = TreeArrayHelpers.updateNodeProperty(
            nodes,
            data.step_id,
            'status',
            data.status,
          );

          dispatch({
            type: 'UPDATE_STEP',
            payload: updatedNodes,
          });
        }
      } catch (err) {
        console.error('Failed to parse SSE step status:', err);
      }
    };

    sse.addEventListener('connected', () => {
      console.log('🟢 [Studio SSE] Connected');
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
      position: { x: 0, y: 0 },
      title: 'New Step',
      children: [],
      parentId,
    });
    await WorkflowService.addStep(newStep, nodes, dispatch);
  };

  const handleDeleteChild = async (id: string) => {
    await WorkflowService.deleteStep(id, nodes, dispatch);
  };

  const handleCanvasClick = (event: React.MouseEvent) => {
    const clickedNode = (event.target as Element).closest('[data-node]');
    if (clickedNode) return;
    if (selectedStepId) {
      dispatch({ type: 'SET_SELECTED_STEP', payload: null });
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
      app: category === 'web' ? 'web' : category === 'os' ? 'os' : 'none',
      position: { x: 0, y: 0 },
      status: 'idle',
      parentId,
      children: [],
    });
    await WorkflowService.addStep(newStep, nodes, dispatch);
  };

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
  };

  const handleDragOver = (event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden">
      {/* CANVAS */}
      <div
        ref={canvasRef}
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onClick={handleCanvasClick}
        className="relative flex-1 overflow-auto bg-gray-50">
        {/* DOT GRID */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            backgroundImage:
              'radial-gradient(circle, #d1d5db 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* NODES */}
        <div className="relative z-10 min-h-full flex flex-col items-center py-20 px-20 gap-0">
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
      </div>
    </div>
  );
};

export default WorkflowStudio;
