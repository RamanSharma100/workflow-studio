import clsx from 'clsx';
import { useRef } from 'react';
import { v4 as _uidv4 } from 'uuid';

import type { WorkflowStep } from '../../../../types/workflow';

import useToast from '../../../../hooks/useToast';
import useWorkflow from '../../../../hooks/useWorkflow';
import { DragandDropService } from '../../../../services/dnd.service';
import { WorkflowService } from '../../../../services/workflow.service';

type NodeProps = WorkflowStep;

const Node = ({ title, type, id }: NodeProps) => {
  const nodeRef = useRef<HTMLDivElement>(null);
  const nodeDndService = new DragandDropService(nodeRef);
  const toast = useToast();
  const {
    state: { steps: nodes, selectedStepId },
    dispatch,
  } = useWorkflow();
  const nodeType = type || 'empty';

  const handleDrop = async (
    event: React.DragEvent<HTMLDivElement>,
    data: any
  ) => {
    if (!data) {
      return;
    }
    if (nodeType === 'end') {
      return toast.error('Cannot add step to an end node');
    }
    const [type, app] = data.split('_');
    if (!type || !app) {
      console.error('Invalid data format:', data);
      return;
    }

    const step: WorkflowStep = {
      id: _uidv4(),
      type: type as WorkflowStep['type'],
      app: app as WorkflowStep['app'],
      ...(app === 'browser'
        ? {
            src: 'chrome',
          }
        : {}),
      props: {
        position: {
          x: event.clientX,
          y: event.clientY,
        },
      },
      title: `${type} - ${app}`,
      children: [],
      parentId: id || undefined,
    };

    await WorkflowService.addStep(step, nodes, dispatch);
  };

  const toggleSelect = (event: React.MouseEvent) => {
    event.stopPropagation();
    if (type == 'root' || type == 'end')
      return toast.error(`Cannot select ${type} node`);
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
      <p className="text-xs text-gray-500">{type}</p>
    </div>
  );
};

export default Node;
