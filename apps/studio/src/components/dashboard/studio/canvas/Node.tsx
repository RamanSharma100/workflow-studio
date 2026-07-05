import clsx from 'clsx';
import { useRef } from 'react';
import { v4 as _uidv4 } from 'uuid';
import {
  FaGlobe,
  FaTerminal,
  FaCogs,
  FaPlay,
  FaStop,
  FaChevronRight,
  FaCircleNotch,
  FaCheckCircle,
  FaExclamationCircle,
} from 'react-icons/fa';

import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';
import useToast from '@/hooks/useToast';
import useWorkflow from '@/hooks/useWorkflow';
import { DragandDropService } from '@/services/dnd.service';
import { WorkflowService } from '@/services/workflow.service';

type NodeProps = WorkflowStep;

const getDomainIcon = (domain: string, title?: string, status?: string) => {
  if (status === 'running')
    return <FaCircleNotch className="text-primary-500 animate-spin" />;
  if (status === 'completed')
    return <FaCheckCircle className="text-green-500" />;
  if (status === 'failed')
    return <FaExclamationCircle className="text-red-500" />;

  if (title === 'Start') return <FaPlay className="text-green-500" />;
  if (title === 'End') return <FaStop className="text-red-500" />;

  switch (domain) {
    case 'web':
      return <FaGlobe className="text-blue-500" />;
    case 'os':
      return <FaTerminal className="text-purple-500" />;
    case 'utility':
      return <FaCogs className="text-amber-500" />;
    default:
      return <FaChevronRight className="text-gray-400" />;
  }
};

const Node = ({ title, domain, id, action, status = 'idle' }: NodeProps) => {
  const nodeRef = useRef<HTMLDivElement>(null);
  const nodeDndService = new DragandDropService(nodeRef);
  const toast = useToast();
  const {
    state: {
      workflow: { steps: nodes },
      selectedStepId,
    },
    dispatch,
  } = useWorkflow();

  const isSelected = selectedStepId === id;
  const isTerminal = domain === 'terminal';

  const handleDrop = async (data: any) => {
    if (!data) return;
    if (isTerminal && title === 'End') {
      return toast.error('Cannot add step after the end node');
    }

    const [action, domain] = data.split('_');
    if (!action || !domain) return;

    // Determine the correct 'app' value based on the domain
    let appValue: WorkflowStep['app'] = 'none';
    if (domain === 'web') appValue = 'web';
    else if (domain === 'os') appValue = 'os';

    const stepData: any = {
      id: _uidv4(),
      action: action as any,
      domain: domain as any,
      config: {},
      browser: domain === 'web' ? { name: 'chrome' } : undefined,
      onFail: 'stop',
      status: 'idle',
      position: {
        x: 0,
        y: 0,
      },
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} (${domain})`,
      children: [],
      parentId: id || undefined,
    };

    if (domain === 'web') {
      stepData.app = 'web';
    } else if (domain === 'os') {
      stepData.app = 'os';
    } else if (domain === 'terminal') {
      stepData.app = 'none';
    }

    try {
      const step: WorkflowStep = WorkflowStepSchema.parse(stepData);
      await WorkflowService.addStep(step, nodes, dispatch);
      toast.success(`Added ${action} step`);
    } catch (error: any) {
      console.error('Schema validation failed:', error);
      toast.error('Failed to create step: Invalid schema');
    }
  };

  const toggleSelect = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (isTerminal) return;

    dispatch({
      type: 'SET_SELECTED_STEP',
      payload: isSelected ? null : id,
    });
  };

  return (
    <div
      ref={nodeRef}
      onClick={toggleSelect}
      onDragOver={nodeDndService.handleDragOver}
      onDrop={(e) => nodeDndService.handleDrop(e, handleDrop)}
      onDragLeave={nodeDndService.handleDragLeave}
      data-node
      className={clsx(
        'group relative flex flex-col min-w-[260px] px-5 py-4 rounded-3xl transition-all duration-300 cursor-pointer overflow-hidden',
        'border select-none active:scale-[0.98]',
        'backdrop-blur-2xl shadow-sm hover:shadow-md',

        status === 'running'
          ? 'bg-primary-500/10 border-primary-500 shadow-[0_0_40px_rgba(59,130,246,0.35)] ring-1 ring-primary-500'
          : status === 'completed'
            ? 'bg-green-500/10 border-green-500 shadow-[0_0_30px_rgba(34,197,94,0.25)]'
            : status === 'failed'
              ? 'bg-red-500/10 border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.25)]'
              : isSelected
                ? 'bg-violet-500/5 dark:bg-white/10 border-violet-500 dark:border-violet-400 shadow-[0_0_20px_rgba(139,92,246,0.15)] ring-1 ring-violet-500'
                : 'bg-white dark:bg-white/3 border-gray-200 dark:border-white/10 hover:border-violet-300 dark:hover:border-white/20 hover:bg-gray-50/50 dark:hover:bg-white/5',
      )}>
      {/* Background patterns */}
      <div className="absolute inset-0 opacity-[0.04] pointer-events-none bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.7)_1px,transparent_1px)] bg-[length:18px_18px]" />
      <div className="flex items-center gap-4 relative z-10">
        <div
          className={clsx(
            'p-3 rounded-xl transition-all duration-300 shadow-inner',
            status === 'running'
              ? 'bg-primary-100 dark:bg-primary-800 animate-spin-slow'
              : status === 'completed'
                ? 'bg-green-100 dark:bg-green-800'
                : status === 'failed'
                  ? 'bg-red-100 dark:bg-red-800'
                  : isSelected
                    ? 'bg-primary-50 dark:bg-primary-900/30'
                    : 'bg-gray-100/50 dark:bg-gray-800/50',
          )}>
          {getDomainIcon(domain, title, status)}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2 overflow-hidden">
            <h3
              className={clsx(
                'font-bold truncate text-sm sm:text-base tracking-tight transition-colors',
                status === 'running'
                  ? 'text-primary-600 dark:text-primary-400'
                  : status === 'completed'
                    ? 'text-green-600 dark:text-green-400'
                    : status === 'failed'
                      ? 'text-red-600 dark:text-red-400'
                      : isSelected
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-gray-800 dark:text-gray-100',
              )}>
              {title}
            </h3>
            {status !== 'idle' && (
              <span
                className={clsx(
                  'text-[8px] font-black uppercase px-1.5 py-0.5 rounded-full border leading-none transition-all',
                  status === 'running'
                    ? 'bg-primary-500/10 border-primary-500 text-primary-500 animate-pulse'
                    : status === 'completed'
                      ? 'bg-green-500/10 border-green-500 text-green-500'
                      : 'bg-red-500/10 border-red-500 text-red-500',
                )}>
                {status}
              </span>
            )}
          </div>
          <p className="text-[10px] text-gray-400 dark:text-gray-500 font-bold uppercase tracking-[0.1em] mt-0.5 leading-none">
            {action !== 'none' ? action : domain}
          </p>
        </div>
      </div>

      {isSelected && (
        <div className="absolute right-0 top-0 w-1.5 h-full bg-violet-500 pointer-events-none" />
      )}
    </div>
  );
};

export default Node;
