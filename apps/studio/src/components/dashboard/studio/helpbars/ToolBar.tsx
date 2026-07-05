import {
  FaSave,
  FaPlay,
  FaUndo,
  FaRedo,
  FaSearchPlus,
  FaSearchMinus,
  FaExpand,
  FaSync,
} from 'react-icons/fa';
import { FiSettings } from 'react-icons/fi';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button } from '@/shared';
import useAPI from '@/hooks/useAPI';
import useToast from '@/hooks/useToast';
import useWorkflow from '@/hooks/useWorkflow';
import { WorkflowService } from '@/services/workflow.service';

const Toolbar = () => {
  const api = useAPI(true);
  const {
    state: {
      workflow,
    },
    dispatch,
  } = useWorkflow();
  const toast = useToast();
  const queryClient = useQueryClient();

  const saveMutation = useMutation({
    mutationFn: () => WorkflowService.update(api, workflow.id, { data: workflow }),
    onSuccess: () => {
      toast.success('Workflow saved successfully');
      queryClient.invalidateQueries({ queryKey: ['workflow', workflow.id] });
    },
    onError: (error: any) => {
      toast.error(`Failed to save workflow: ${error.message || 'Unknown error'}`);
    },
  });

  const handleRun = async () => {
    dispatch({ type: 'SET_SCREENSHOT', payload: null });
    try {
      await WorkflowService.run(api, workflow, toast);
    } catch (error: any) {
      toast.error(`Failed to run workflow: ${error.message || 'Unknown error'}`);
    }
  };


  return (
    <div className="flex items-center gap-1 bg-bg/90 backdrop-blur-md border border-border p-1.5 rounded-2xl shadow-xl">
      <div className="flex items-center border-r border-border pr-1 mr-1">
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
          className="p-2.5 rounded-xl transition-all shadow-md hover:scale-105 active:scale-95 bg-primary-600 hover:bg-primary-700 text-white border-none ml-1"
          title="Run Workflow"
          onClick={handleRun}>
          <FaPlay className="w-3.5 h-3.5" />
        </Button>
      </div>

      <div className="flex items-center border-r border-border pr-1 mr-1">
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-subtle"
          title="Undo"
          disabled>
          <FaUndo className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-subtle"
          title="Redo"
          disabled>
          <FaRedo className="w-3.5 h-3.5" />
        </Button>
      </div>

      <div className="flex items-center border-r border-border pr-1 mr-1">
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Zoom Out">
          <FaSearchMinus className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Zoom In">
          <FaSearchPlus className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="icon"
          className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
          title="Fit to Screen">
          <FaExpand className="w-3.5 h-3.5" />
        </Button>
      </div>

      <Button
        variant="icon"
        className="p-2.5 rounded-xl hover:bg-surface transition-all text-text-muted"
        title="Settings">
        <FiSettings className="w-4 h-4" />
      </Button>
    </div>
  );
};

export default Toolbar;

