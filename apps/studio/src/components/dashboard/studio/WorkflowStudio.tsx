import { useEffect, useMemo, useRef } from 'react';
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

  const executionSummary = useMemo(() => {
    const flattened: WorkflowStep[] = [];

    const walk = (steps: WorkflowStep[]) => {
      steps.forEach((step) => {
        flattened.push(step);
        if (step.children?.length) {
          walk(step.children);
        }
      });
    };

    walk(nodes);

    const counts = flattened.reduce(
      (acc, step) => {
        acc[step.status || 'idle'] = (acc[step.status || 'idle'] || 0) + 1;
        return acc;
      },
      { idle: 0, running: 0, completed: 0, failed: 0 } as Record<
        'idle' | 'running' | 'completed' | 'failed',
        number
      >,
    );

    const runningStep = flattened.find((step) => step.status === 'running');

    return {
      counts,
      runningStep,
      total: flattened.length,
    };
  }, [nodes]);

  useEffect(() => {
    const sse = new EventSource('http://localhost:4000/api/studio/stream');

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
      } catch {
        return;
      }
    };

    sse.addEventListener('connected', () => {
      return;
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

        <div className="absolute top-4 left-4 z-20 max-w-md rounded-3xl border border-white/10 bg-gray-950/90 p-4 text-white shadow-2xl backdrop-blur-xl">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.25em] text-gray-400">
                Workflow execution
              </p>
              <h2 className="mt-1 text-lg font-bold">
                {executionSummary.runningStep
                  ? `Running: ${executionSummary.runningStep.title}`
                  : 'Waiting to run'}
              </h2>
            </div>
            <div className="rounded-2xl bg-white/5 px-3 py-2 text-right">
              <div className="text-[10px] uppercase tracking-[0.2em] text-gray-400">
                Steps
              </div>
              <div className="text-lg font-black">{executionSummary.total}</div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-[11px] font-bold uppercase tracking-[0.16em]">
            <div className="rounded-2xl bg-white/5 px-2 py-3">
              <div className="text-gray-400">Idle</div>
              <div className="mt-1 text-base text-gray-100">
                {executionSummary.counts.idle}
              </div>
            </div>
            <div className="rounded-2xl bg-blue-500/15 px-2 py-3">
              <div className="text-blue-200">Running</div>
              <div className="mt-1 text-base text-blue-100">
                {executionSummary.counts.running}
              </div>
            </div>
            <div className="rounded-2xl bg-green-500/15 px-2 py-3">
              <div className="text-green-200">Done</div>
              <div className="mt-1 text-base text-green-100">
                {executionSummary.counts.completed}
              </div>
            </div>
            <div className="rounded-2xl bg-red-500/15 px-2 py-3">
              <div className="text-red-200">Failed</div>
              <div className="mt-1 text-base text-red-100">
                {executionSummary.counts.failed}
              </div>
            </div>
          </div>
        </div>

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
