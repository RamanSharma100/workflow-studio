import clsx from 'clsx';
import { useRef } from 'react';
import { v4 as _uidv4 } from 'uuid';

import { WorkflowStepSchema, type WorkflowStep } from '@/models/workflow';

import useToast from '@/hooks/useToast';
import useWorkflow from '@/hooks/useWorkflow';
import { DragandDropService } from '@/services/dnd.service';
import { WorkflowService } from '@/services/workflow.service';

type NodeProps = WorkflowStep;

const Node = ({ title, domain, id }: NodeProps) => {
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
  const nodeType = domain || 'terminal';

  const handleDrop = async (
    event: React.DragEvent<HTMLDivElement>,
    data: any
  ) => {
    if (!data) {
      return;
    }
    if (nodeType === 'terminal' || title === 'End') {
      return toast.error('Cannot add step to an end node');
    }
    const [type, app] = data.split('_');
    if (!type || !app) {
      console.error('Invalid data format:', data);
      return;
    }

    const step: WorkflowStep = WorkflowStepSchema.parse({
      id: _uidv4(),
      action: 'none',
      domain: 'web',
      config: {},
      onFail: 'stop',
      app: app as WorkflowStep['app'],
      position: {
        x: event.clientX,
        y: event.clientY,
      },
      title: `${type} - ${app}`,
      children: [],
      parentId: id || undefined,
    });

    await WorkflowService.addStep(step, nodes, dispatch);
  };

  const toggleSelect = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (nodeType === 'terminal') {
      return toast.error(`Cannot select ${nodeType} node`);
    }
    if (selectedStepId === id) {
      dispatch({
        type: 'SET_SELECTED_STEP',
        payload: null,
      });
    } else {
      dispatch({
        type: 'SET_SELECTED_STEP',
        payload: id,
      });
    }
  };

  return (
    <div
      onClick={toggleSelect}
      onDragOver={nodeDndService.handleDragOver}
      onDrop={(e) => nodeDndService.handleDrop(e, handleDrop)}
      onDragLeave={nodeDndService.handleDragLeave}
      ref={nodeRef}
      data-node
      className={clsx('rounded px-4 py-2 border shadow min-w-[160px]', {
        'border-blue-500': selectedStepId === id,
      })}>
      <p className="font-bold capialize">{title}</p>
      <p className="text-xs text-gray-500">{domain}</p>
    </div>
  );
};

export default Node;
