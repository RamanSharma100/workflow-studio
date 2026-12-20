import { useEffect, useRef, useState } from 'react';
import {
  FaSave,
  FaPlay,
  FaCircle,
  FaStop,
  FaUndo,
  FaRedo,
  FaSearchPlus,
  FaSearchMinus,
  FaExpand,
  FaSync,
  FaDesktop,
  FaSitemap,
  FaTv,
  FaDownload,
  FaUpload,
} from 'react-icons/fa';
import { FiSettings } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/shared';

import useAPI from '@/hooks/useAPI';
import useToast from '@/hooks/useToast';
import useWorkflow from '@/hooks/useWorkflow';
import { WorkflowService } from '@/services/workflow.service';
import {
  appendGraphSteps,
  exportWorkflowAsJSON,
  normalizeAndValidateAISteps,
  parseImportedWorkflowJSON,
  treeToGraph,
} from '@/utils';

type ToolbarProps = {
  onOpenProperties?: () => void;
};

const Toolbar = ({ onOpenProperties }: ToolbarProps) => {
  const navigate = useNavigate();
  const api = useAPI(true);
  const {
    state: {
      workflow,
      history,
      historyIndex,
    },
    dispatch,
  } = useWorkflow();

  const canUndo = !history || historyIndex <= 0;
  const canRedo = !history || historyIndex >= history.length - 1;
  const toast = useToast();
  const queryClient = useQueryClient();
  const [isRecording, setIsRecording] = useState(false);
  const [recordedCount, setRecordedCount] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workflowRef = useRef(workflow);

  useEffect(() => {
    workflowRef.current = workflow;
  }, [workflow]);

  useEffect(() => {
    const handleRecordedStep = (event: Event) => {
      const customEv = event as CustomEvent;
      if (!customEv.detail) return;
      const normalized = normalizeAndValidateAISteps([customEv.detail]);
      if (normalized.length === 0) return;

      const curr = workflowRef.current;
      const { steps: newSteps, edges: newEdges } = appendGraphSteps(
        curr.steps || [],
        (curr as any).edges || [],
        normalized,
      );
      dispatch({
        type: 'UPDATE_GRAPH',
        payload: { steps: newSteps, edges: newEdges },
      });
      setRecordedCount((c) => c + 1);
    };

    window.addEventListener('workflow-recorded-step', handleRecordedStep);
    return () =>
      window.removeEventListener('workflow-recorded-step', handleRecordedStep);
  }, [dispatch]);

  const resolveRunnerId = async (): Promise<string | null> => {
    const targetIds = workflow.settings?.agentIds || [];
    if (targetIds.length > 0) return targetIds[0];
    try {
      const runners = await api.get('/runner/list');
      const list = Array.isArray(runners) ? runners : runners?.data || [];
      if (list.length > 0) return list[0].id || list[0].name || list[0].runner_id;
    } catch {
      // ignore
    }
    return null;
  };

  const handleToggleRecord = async () => {
    const runnerId = await resolveRunnerId();
    if (!runnerId) {
      toast.error('No connected runner found. Start your runner agent first.');
      return;
    }

    if (isRecording) {
      try {
        await api.post('/runner/record/stop', {
          runner_id: runnerId,
          workflow_id: workflow.id || 'default',
        });
        setIsRecording(false);
        toast.success(`Stopped recording (${recordedCount} step(s) captured)`);
      } catch (err: any) {
        toast.error(`Failed to stop recording: ${err?.message || 'Unknown error'}`);
      }
      return;
    }

    const startUrl = window.prompt(
      'Enter URL to start recording:',
      'https://www.google.com',
    );
    if (startUrl === null) return;

    try {
      setRecordedCount(0);
      await api.post('/runner/record/start', {
        runner_id: runnerId,
        workflow_id: workflow.id || 'default',
        start_url: startUrl.trim() || 'https://www.google.com',
      });
      setIsRecording(true);
      toast.info('Recording started! Interact with the opened Chrome browser.');
    } catch (err: any) {
      toast.error(`Failed to start recording: ${err?.message || 'Unknown error'}`);
    }
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedWorkflowJSON(text);
      const normalized = normalizeAndValidateAISteps(imported.steps);
      const { steps: newSteps, edges: newEdges } = treeToGraph(
        normalized,
        (imported.edges as any[]) || [],
      );
      dispatch({
        type: 'UPDATE_GRAPH',
        payload: { steps: newSteps, edges: newEdges },
      });
      toast.success(`Imported workflow "${imported.name}" (${newSteps.length} nodes)`);
    } catch (err: any) {
      toast.error(`Invalid workflow JSON: ${err?.message || 'Parse error'}`);
    } finally {
      e.target.value = '';
    }
  };

  const saveMutation = useMutation({
    mutationFn: () =>
      WorkflowService.update(api, workflow.id, {
        name: workflow.name,
        description: workflow.description,
        data: {
          ...workflow,
          edges: (workflow as any).edges || [],
        },
      }),
    onSuccess: () => {
      toast.success('Workflow saved successfully!');
      queryClient.invalidateQueries({ queryKey: ['workflow', workflow.id] });
    },
    onError: (error: any) => {
      const serverMsg =
        typeof error?.response?.data === 'string'
          ? error.response.data.trim()
          : error?.response?.data?.message || error?.response?.data?.error;
      toast.error(
        `Failed to save workflow: ${serverMsg || error.message || 'Unknown error'}`,
      );
    },
  });

  const handleRun = async () => {
    dispatch({ type: 'RESET_STEP_STATUSES' });
    dispatch({ type: 'CLEAR_EXECUTION_ARTIFACTS' });
    dispatch({ type: 'CLEAR_EXECUTION_LOGS' });
    window.dispatchEvent(new CustomEvent('open-execution-logs'));
    try {
      await WorkflowService.run(api, workflow, toast);
    } catch (error: any) {
      toast.error(`Failed to run workflow: ${error.message || 'Unknown error'}`);
    }
  };

  const handleZoomIn = () => {
    window.dispatchEvent(new CustomEvent('canvas-zoom-in'));
    toast.info('Zoomed in canvas');
  };

  const handleZoomOut = () => {
    window.dispatchEvent(new CustomEvent('canvas-zoom-out'));
    toast.info('Zoomed out canvas');
  };

  const handleZoomFit = () => {
    window.dispatchEvent(new CustomEvent('canvas-zoom-fit'));
    toast.info('Reset canvas zoom');
  };

  const handleAutoLayout = () => {
    window.dispatchEvent(new CustomEvent('canvas-auto-layout'));
    toast.success('Organized canvas layout');
  };

  const handleOpenProperties = () => {
    dispatch({ type: 'SET_SELECTED_STEP', payload: null });
    if (onOpenProperties) {
      onOpenProperties();
    }
    window.dispatchEvent(new CustomEvent('open-properties'));
    toast.info('Opened Workflow Settings & Execution Targets');
  };


  return (
    <div className="flex items-center gap-1.5 bg-bg/90 backdrop-blur-md border border-border p-1.5 rounded-2xl shadow-xl">
      {/* Save & Run Group */}
      <div className="flex items-center border-r border-border pr-1.5 mr-1">
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Save Workflow"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}>
          {saveMutation.isPending ? <FaSync className="animate-spin w-4 h-4" /> : <FaSave className="w-4 h-4" />}
        </Button>
        <Button
          variant="primary"
          className="p-2.5 rounded-xl transition-all shadow-md hover:scale-105 active:scale-95 bg-primary-600 hover:bg-primary-700 text-white border-none ml-1 flex items-center justify-center"
          title="Run Workflow"
          onClick={handleRun}>
          <FaPlay className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className={`p-2.5 rounded-xl transition-all ml-1 flex items-center gap-1.5 ${
            isRecording
              ? 'bg-red-500/20 text-red-400 border border-red-500/40 animate-pulse'
              : 'hover:bg-red-500/15 text-text-muted hover:text-red-400'
          }`}
          title={isRecording ? 'Stop Recording' : 'Record Browser Actions'}
          onClick={handleToggleRecord}>
          {isRecording ? (
            <>
              <FaStop className="w-3.5 h-3.5" />
              <span className="text-[10px] font-bold">{recordedCount}</span>
            </>
          ) : (
            <FaCircle className="w-3 h-3 text-red-500" />
          )}
        </Button>
      </div>

      {/* Export / Import Workflow JSON (QA) */}
      <div className="flex items-center border-r border-border pr-1.5 mr-1">
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Export Workflow (.json)"
          onClick={() => {
            exportWorkflowAsJSON({
              name: workflow.name,
              description: workflow.description,
              steps: workflow.steps,
              edges: (workflow as any).edges || [],
              variables: workflow.variables,
            });
            toast.success('Exported workflow JSON!');
          }}>
          <FaDownload className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Import Workflow (.json)"
          onClick={() => fileInputRef.current?.click()}>
          <FaUpload className="w-3.5 h-3.5" />
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          onChange={handleImportFile}
        />
      </div>

      {/* History Controls (Undo / Redo) */}
      <div className="flex items-center border-r border-border pr-1.5 mr-1">
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Undo Step Change"
          disabled={canUndo}
          onClick={() => {
            dispatch({ type: 'UNDO' });
            toast.info('Undid last step change');
          }}>
          <FaUndo className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Redo Step Change"
          disabled={canRedo}
          onClick={() => {
            dispatch({ type: 'REDO' });
            toast.info('Redid step change');
          }}>
          <FaRedo className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Canvas Zoom & Scale View Controls */}
      <div className="flex items-center border-r border-border pr-1.5 mr-1">
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Zoom Out"
          onClick={handleZoomOut}>
          <FaSearchMinus className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Zoom In"
          onClick={handleZoomIn}>
          <FaSearchPlus className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Reset Zoom / Fit Screen"
          onClick={handleZoomFit}>
          <FaExpand className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Auto Layout Graph"
          onClick={handleAutoLayout}>
          <FaSitemap className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Settings & Execution Targets Button */}
      <Button
        variant="icon"
        className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
        title="Settings & Execution Targets"
        onClick={handleOpenProperties}>
        <FiSettings className="w-4 h-4" />
      </Button>

      {/* Live Screen Feed Toggle */}
      <Button
        variant="icon"
        className="p-2.5 rounded-xl hover:bg-violet-500/20 hover:text-violet-400 transition-all text-text-muted border border-violet-500/20"
        title="Toggle Live Screen View"
        onClick={() => {
          window.dispatchEvent(new CustomEvent('toggle-live-view'));
          toast.info('Toggled Live Screen View');
        }}>
        <FaTv className="w-3.5 h-3.5 text-violet-400" />
      </Button>

      {/* Live OS Remote Control Page Shortcut */}
      <Button
        variant="icon"
        className="p-2.5 rounded-xl hover:bg-cyan-500/20 hover:text-cyan-400 transition-all text-text-muted ml-0.5 border border-cyan-500/20"
        title="Launch Live OS Remote Control Desktop"
        onClick={() => navigate('/dashboard/remote-control')}>
        <FaDesktop className="w-4 h-4 text-cyan-400 animate-pulse" />
      </Button>
    </div>
  );
};

export default Toolbar;
