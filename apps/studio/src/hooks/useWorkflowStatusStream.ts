import { useEffect, useRef } from 'react';
import type { Dispatch } from 'react';

import type { WorkflowStep } from '@/models/workflow';
import type { FlowAction } from '@/types/flowstate';
import { axiosClient } from '@/lib/axiosClient';
import useAPI from '@/hooks/useAPI';
import {
  ExecutionStatusEventSchema,
  TreeArrayHelpers,
  type ParsedExecutionStatusEvent,
} from '@/utils';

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
  const api = useAPI(true);
  const apiRef = useRef(api);
  const nodesRef = useRef(nodes);
  const workflowIdRef = useRef(workflowId);
  const lastEventIdRef = useRef<number>(0);
  const seenEventIdsRef = useRef<Set<number>>(new Set());
  const sseHealthyRef = useRef<boolean>(false);

  useEffect(() => {
    apiRef.current = api;
  }, [api]);

  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  useEffect(() => {
    workflowIdRef.current = workflowId;
    lastEventIdRef.current = 0;
    seenEventIdsRef.current.clear();
  }, [workflowId]);

  useEffect(() => {
    const processStatusPayload = (rawPayload: unknown) => {
      const parsed = ExecutionStatusEventSchema.safeParse(rawPayload);
      if (!parsed.success) return;

      const data: ParsedExecutionStatusEvent = parsed.data;

      if (
        data.workflow_id &&
        workflowIdRef.current &&
        data.workflow_id !== 'default' &&
        data.workflow_id !== workflowIdRef.current
      ) {
        return;
      }

      if (typeof data.event_id === 'number') {
        if (seenEventIdsRef.current.has(data.event_id)) return;
        seenEventIdsRef.current.add(data.event_id);
        if (data.event_id > lastEventIdRef.current) {
          lastEventIdRef.current = data.event_id;
        }
      }

      if (data.status === 'recorded_step') {
        const recordedStep =
          data.data && typeof data.data === 'object' && 'step' in data.data
            ? (data.data as { step?: unknown }).step
            : undefined;
        if (recordedStep) {
          window.dispatchEvent(
            new CustomEvent('workflow-recorded-step', { detail: recordedStep }),
          );
        }
        return;
      }

      const isWorkflowSummary = data.step_id === '__workflow__';

      if (!isWorkflowSummary) {
        const updatedNodes = TreeArrayHelpers.updateNodeProperty(
          nodesRef.current,
          data.step_id,
          'status',
          data.status,
        );
        nodesRef.current = updatedNodes;

        dispatch({
          type: 'UPDATE_STEP',
          payload: updatedNodes,
        });
      }

      const targetStep = isWorkflowSummary
        ? undefined
        : TreeArrayHelpers.findNode(nodesRef.current, data.step_id);
      const stepTitle = isWorkflowSummary
        ? 'Workflow Run'
        : targetStep?.title || data.step_id;

      const level =
        data.status === 'completed'
          ? 'success'
          : data.status === 'failed'
            ? 'error'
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
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          timestamp: new Date().toLocaleTimeString(),
          level,
          stepId: data.step_id,
          stepTitle,
          message: logMessage,
        },
      });

      if (data.artifact) {
        dispatch({
          type: 'ADD_EXECUTION_ARTIFACT',
          payload: {
            id: `${data.step_id}-${data.artifact.filename}`,
            stepId: data.step_id,
            stepTitle,
            filename: data.artifact.filename,
            format: data.artifact.format,
            mimeType: data.artifact.mimeType,
            content: data.artifact.content,
            rows: data.artifact.rows ?? data.data,
            rowCount: data.artifact.rowCount,
            localPath: data.artifact.localPath,
            timestamp: new Date().toLocaleTimeString(),
          },
        });
      } else if (
        data.data !== undefined &&
        data.data !== null &&
        (!Array.isArray(data.data) || data.data.length > 0)
      ) {
        const rowCount = Array.isArray(data.data) ? data.data.length : 1;
        dispatch({
          type: 'ADD_EXECUTION_ARTIFACT',
          payload: {
            id: `${data.step_id}-scraped_data`,
            stepId: data.step_id,
            stepTitle,
            filename: `${stepTitle.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'scraped_data'}.csv`,
            format: 'csv',
            rows: data.data,
            rowCount,
            timestamp: new Date().toLocaleTimeString(),
          },
        });
      }

      if (data.screenshot) {
        dispatch({
          type: 'SET_SCREENSHOT',
          payload: data.screenshot,
        });
      } else if (data.status === 'failed' && isWorkflowSummary) {
        dispatch({
          type: 'SET_SCREENSHOT',
          payload: null,
        });
      }
    };

    const streamUrl = buildStudioStreamUrl();
    const sse = new EventSource(streamUrl);
    dispatch({ type: 'SET_STREAM_STATUS', payload: 'connecting' });

    const handleWorkflowStatus = (event: MessageEvent) => {
      try {
        processStatusPayload(JSON.parse(event.data));
      } catch {
        // ignore malformed SSE payloads
      }
    };

    const handleConnected = () => {
      sseHealthyRef.current = true;
      dispatch({ type: 'SET_STREAM_STATUS', payload: 'connected' });
    };

    const handlePing = () => {
      sseHealthyRef.current = true;
      dispatch({ type: 'SET_STREAM_STATUS', payload: 'connected' });
    };

    const handleError = () => {
      sseHealthyRef.current = false;
      dispatch({ type: 'SET_STREAM_STATUS', payload: 'polling' });
    };

    sse.addEventListener('workflow_status', handleWorkflowStatus);
    sse.addEventListener('connected', handleConnected);
    sse.addEventListener('ping', handlePing);
    sse.addEventListener('error', handleError);

    const pollInterval = window.setInterval(async () => {
      const targetWf = workflowIdRef.current;
      if (!targetWf) return;
      try {
        const res = await apiRef.current.get('/studio/workflow/status', {
          workflow_id: targetWf,
          after: lastEventIdRef.current,
        });
        const events = Array.isArray(res?.events) ? res.events : [];
        for (const ev of events) {
          processStatusPayload(ev);
        }
      } catch {
        // ignore transient poll failures
      }
    }, 2500);

    return () => {
      window.clearInterval(pollInterval);
      sse.removeEventListener('workflow_status', handleWorkflowStatus);
      sse.removeEventListener('connected', handleConnected);
      sse.removeEventListener('ping', handlePing);
      sse.removeEventListener('error', handleError);
      sse.close();
    };
  }, [dispatch]);
};

export default useWorkflowStatusStream;
