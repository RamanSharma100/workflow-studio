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

        if (data.workflow_id !== workflowIdRef.current) {
          return;
        }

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
