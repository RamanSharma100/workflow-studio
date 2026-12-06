import {
  FaSave,
  FaPlay,
  FaUndo,
  FaRedo,
  FaSearchPlus,
  FaSearchMinus,
  FaExpand,
  FaSync,
  FaDesktop,
  FaSitemap,
  FaTv,
} from 'react-icons/fa';
import { FiSettings } from 'react-icons/fi';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/shared';

import useAPI from '@/hooks/useAPI';
import useToast from '@/hooks/useToast';
import useWorkflow from '@/hooks/useWorkflow';
import { WorkflowService } from '@/services/workflow.service';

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

  const clearStatuses = (stepsList: any[]): any[] => {
    return stepsList.map((step) => ({
      ...step,
      status: undefined,
    }));
  };

  const handleRun = async () => {
    dispatch({ type: 'SET_SCREENSHOT', payload: null });
    if (workflow.steps && workflow.steps.length > 0) {
      dispatch({
        type: 'UPDATE_GRAPH',
        payload: {
          steps: clearStatuses(workflow.steps),
          edges: (workflow as any).edges || [],
        },
      });
    }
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
