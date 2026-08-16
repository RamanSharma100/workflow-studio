import { useMemo, useRef, useState, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import clsx from 'clsx';
import { FaGlobe, FaTerminal, FaClock, FaCodeBranch, FaTimes, FaDownload, FaSync } from 'react-icons/fa';

import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';

import { NodeTree } from './canvas/NodeTree';

import useWorkflow from '@/hooks/useWorkflow';
import useWorkflowStatusStream from '@/hooks/useWorkflowStatusStream';
import { WorkflowService } from '@/services/workflow.service';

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

  useWorkflowStatusStream(workflowId, nodes, dispatch);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [activeAddParentId, setActiveAddParentId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.0);

  useEffect(() => {
    const onZoomIn = () => setZoom((z) => Math.min(Number((z + 0.15).toFixed(2)), 2.0));
    const onZoomOut = () => setZoom((z) => Math.max(Number((z - 0.15).toFixed(2)), 0.4));
    const onZoomFit = () => setZoom(1.0);

    window.addEventListener('canvas-zoom-in', onZoomIn);
    window.addEventListener('canvas-zoom-out', onZoomOut);
    window.addEventListener('canvas-zoom-fit', onZoomFit);

    return () => {
      window.removeEventListener('canvas-zoom-in', onZoomIn);
      window.removeEventListener('canvas-zoom-out', onZoomOut);
      window.removeEventListener('canvas-zoom-fit', onZoomFit);
    };
  }, []);

  const handleAddChild = async (parentId: string) => {
    setActiveAddParentId(parentId);
    setIsAddModalOpen(true);
  };

  const handleSelectStepToAdd = async (type: string, category: string) => {
    if (!activeAddParentId) return;

    const newStepData: any = {
      id: uuidv4(),
      domain: category,
      action: type,
      title: `${type.charAt(0).toUpperCase() + type.slice(1)} (${category})`,
      config: {},
      onFail: 'stop',
      position: { x: 0, y: 0 },
      status: 'idle',
      parentId: activeAddParentId,
      children: [],
    };

    if (category === 'web') {
      newStepData.app = 'web';
    } else if (category === 'os') {
      newStepData.app = 'os';
    } else if (category === 'terminal') {
      newStepData.app = 'none';
    }

    try {
      const newStep: WorkflowStep = WorkflowStepSchema.parse(newStepData);
      await WorkflowService.addStep(newStep, nodes, dispatch);
      setIsAddModalOpen(false);
      setActiveAddParentId(null);
    } catch (e) {
      console.error('Failed to create step:', e);
    }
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

    const newStepData: any = {
      id: uuidv4(),
      domain: category,
      action: type,
      title: `${type.charAt(0).toUpperCase() + type.slice(1)} (${category})`,
      config: {},
      onFail: 'stop',
      position: { x: 0, y: 0 },
      status: 'idle',
      parentId,
      children: [],
    };

    if (category === 'web') {
      newStepData.app = 'web';
    } else if (category === 'os') {
      newStepData.app = 'os';
    } else if (category === 'terminal') {
      newStepData.app = 'none';
    }

    const newStep: WorkflowStep = WorkflowStepSchema.parse(newStepData);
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
        className="relative flex-1 overflow-auto bg-surface">
        {/* DOT GRID */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40 dark:opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle, #8b5cf6 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />

        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-4 px-4 py-2.5 rounded-full border border-border bg-bg/90 backdrop-blur-xl shadow-lg text-text">
          <div className="flex items-center gap-2 pr-3 border-r border-border">
            <span className={clsx(
              "w-2 h-2 rounded-full",
              executionSummary.runningStep ? "bg-blue-500 animate-pulse" : "bg-text-subtle"
            )} />
            <span className="text-xs font-bold whitespace-nowrap">
              {executionSummary.runningStep
                ? `Running: ${executionSummary.runningStep.title}`
                : 'Waiting to run'}
            </span>
          </div>
          
          <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-wider text-text-muted">
            <div className="flex items-center gap-1">
              <span>Steps:</span>
              <span className="text-text">{executionSummary.total}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-surface">
              <span className="text-text-muted">Idle:</span>
              <span className="text-text">{executionSummary.counts.idle}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <span>Running:</span>
              <span>{executionSummary.counts.running}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-green-500/10 text-green-600 dark:text-green-400">
              <span>Done:</span>
              <span>{executionSummary.counts.completed}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-red-500/10 text-red-600 dark:text-red-400">
              <span>Failed:</span>
              <span>{executionSummary.counts.failed}</span>
            </div>
          </div>
        </div>

        {/* NODES */}
        <div
          className="relative z-10 min-h-full flex flex-col items-center py-20 px-20 gap-0"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center top',
            transition: 'transform 0.15s ease-out',
          }}>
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

      {/* STEP SELECTOR POPUP MODAL */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-border bg-bg/95 backdrop-blur-xl p-6 shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <div>
                <h3 className="text-sm font-black text-text uppercase tracking-wider">
                  Select Step Type
                </h3>
                <p className="text-[11px] text-text-muted font-medium">
                  Choose a step action to add into your workflow
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-text-muted hover:text-text p-1.5 rounded-lg hover:bg-surface transition-colors"
              >
                <FaTimes className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 max-h-[350px] overflow-y-auto pr-1">
              {[
                { category: 'web', type: 'open', label: 'Open Browser (Web)', desc: 'Start an automated web browser session', icon: <FaGlobe className="text-violet-500 w-3.5 h-3.5" /> },
                { category: 'web', type: 'navigate', label: 'Navigate (Web)', desc: 'Go to a website URL', icon: <FaGlobe className="text-blue-500 w-3.5 h-3.5" /> },
                { category: 'web', type: 'click', label: 'Click Element (Web)', desc: 'Click a button, link or element', icon: <FaGlobe className="text-indigo-500 w-3.5 h-3.5" /> },
                { category: 'web', type: 'type', label: 'Type Text (Web)', desc: 'Type text into a form or element', icon: <FaGlobe className="text-emerald-500 w-3.5 h-3.5" /> },
                { category: 'web', type: 'keyPress', label: 'Key Press (Web)', desc: 'Simulate keyboard keys on active page/element', icon: <FaGlobe className="text-yellow-500 w-3.5 h-3.5" /> },
                { category: 'web', type: 'screenshot', label: 'Screenshot (Web)', desc: 'Capture page screenshot', icon: <FaGlobe className="text-pink-500 w-3.5 h-3.5" /> },
                { category: 'web', type: 'scrape', label: 'Extract Text (Web)', desc: 'Extract text or attributes from element', icon: <FaDownload className="text-orange-500 w-3.5 h-3.5" /> },
                { category: 'os', type: 'runCommand', label: 'Run Command (OS)', desc: 'Run a system terminal command', icon: <FaTerminal className="text-purple-500 w-3.5 h-3.5" /> },
                { category: 'os', type: 'open', label: 'Open App (OS)', desc: 'Open a local app (Chrome, Firefox)', icon: <FaTerminal className="text-gray-500 w-3.5 h-3.5" /> },
                { category: 'os', type: 'keyPress', label: 'Key Press (OS)', desc: 'Simulate system keyboard key combinations', icon: <FaTerminal className="text-pink-500 w-3.5 h-3.5" /> },
                { category: 'os', type: 'focus', label: 'Focus Window (OS)', desc: 'Bring a specific window to the foreground and focus it', icon: <FaTerminal className="text-blue-500 w-3.5 h-3.5" /> },
                { category: 'utility', type: 'delay', label: 'Delay (Utility)', desc: 'Pause execution for a custom duration', icon: <FaClock className="text-amber-500 w-3.5 h-3.5" /> },
                { category: 'logic', type: 'if', label: 'Condition (Logic)', desc: 'Branch execution path based on condition', icon: <FaCodeBranch className="text-cyan-500 w-3.5 h-3.5" /> },
                { category: 'logic', type: 'loop', label: 'Loop (Logic)', desc: 'Repeat execution for a set of actions', icon: <FaSync className="text-indigo-500 w-3.5 h-3.5" /> },
              ].map((step) => (
                <button
                  key={`${step.category}_${step.type}`}
                  onClick={() => handleSelectStepToAdd(step.type, step.category)}
                  className="flex items-center gap-3 p-3 w-full rounded-2xl border border-border hover:border-violet-300 dark:hover:border-violet-500/30 hover:bg-violet-500/[0.04] transition-all text-left group"
                >
                  <div className="w-9 h-9 rounded-xl bg-surface flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                    {step.icon}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-text">
                      {step.label}
                    </h4>
                    <p className="text-[10px] text-text-muted mt-0.5 font-medium leading-none">
                      {step.desc}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkflowStudio;
