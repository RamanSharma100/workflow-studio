import { useEffect, useRef } from 'react';

import type { Dispatch } from 'react';

import type { WorkflowStep } from '@/models/workflow';
import type { FlowAction } from '@/types/flowstate';

import { axiosClient } from '@/lib/axiosClient';
import { TreeArrayHelpers } from '@/utils';

const buildStudioStreamUrl = () => {
  const baseUrl = axiosClient.defaults.baseURL || '';
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');
  return `${normalizedBaseUrl}/studio/stream`;
};

const useWorkflowStatusStream = (
  workflowId: string,
  nodes: WorkflowStep[],
  dispatch: Dispatch<FlowAction>,
) => {
  const nodesRef = useRef(nodes);
  const workflowIdRef = useRef(workflowId);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    workflowIdRef.current = workflowId;
  }, [workflowId]);

  useEffect(() => {
    const streamUrl = buildStudioStreamUrl();
    const sse = new EventSource(streamUrl);

    const handleWorkflowStatus = (event: MessageEvent) => {
      try {
        const data = JSON.parse(event.data);

        if (!data.step_id) return;

        const updatedNodes = TreeArrayHelpers.updateNodeProperty(
          nodesRef.current,
          data.step_id,
          'status',
          data.status,
        );

        dispatch({
          type: 'UPDATE_STEP',
          payload: updatedNodes,
        });

        const targetStep = TreeArrayHelpers.findNode(nodesRef.current, data.step_id);
        const stepTitle = targetStep?.title || data.step_id;
        const level =
          data.status === 'completed'
            ? 'success'
            : data.status === 'failed'
              ? 'error'
              : data.status === 'running'
                ? 'info'
                : 'info';

        const logMessage =
          data.message ||
          (data.status === 'running'
            ? `Executing step: ${stepTitle}`
            : data.status === 'completed'
              ? `Step completed successfully: ${stepTitle}`
              : data.status === 'failed'
                ? `Step execution failed: ${stepTitle}`
                : `Step status updated to ${data.status}: ${stepTitle}`);

        dispatch({
          type: 'ADD_EXECUTION_LOG',
          payload: {
            id: `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
            timestamp: new Date().toLocaleTimeString(),
            level,
            stepId: data.step_id,
            stepTitle,
            message: logMessage,
          },
        });

        if (data.status === 'failed') {
          dispatch({
            type: 'SET_SCREENSHOT',
            payload: null,
          });
        } else if (data.screenshot) {
          dispatch({
            type: 'SET_SCREENSHOT',
            payload: data.screenshot,
          });
        }
      } catch (e) {
        return;
      }
    };

    const handleConnected = () => {
      return;
    };

    sse.addEventListener('workflow_status', handleWorkflowStatus);
    sse.addEventListener('connected', handleConnected);

    return () => {
      sse.removeEventListener('workflow_status', handleWorkflowStatus);
      sse.removeEventListener('connected', handleConnected);
      sse.close();
    };
  }, [dispatch]);
};

export default useWorkflowStatusStream;
