import {
  FaSave,
  FaPlay,
  FaUndo,
  FaRedo,
  FaSearchPlus,
  FaSearchMinus,
  FaExpand,
} from 'react-icons/fa';
import { FiPlus, FiSettings } from 'react-icons/fi';

import { Button } from '@/shared';
import useAPI from '@/hooks/useAPI';
import useToast from '@/hooks/useToast';
import useWorkflow from '@/hooks/useWorkflow';
import { WorkflowService } from '@/services/workflow.service';

const Toolbar = () => {
  const api = useAPI(true);
  const {
    state: {
      workflow: { steps: nodes },
    },
  } = useWorkflow();
  const toast = useToast();

  return (
    <div className="grid grid-cols-9 w-full">
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Add Node">
        <FiPlus />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Save Workflow">
        <FaSave />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Run Workflow"
        onClick={() => WorkflowService.run(api, nodes, toast)}>
        <FaPlay />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Undo Last Action">
        <FaUndo />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Redo Last Action">
        <FaRedo />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Reset Workflow">
        <FaSearchMinus />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Zoom Out">
        <FaSearchPlus />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Zoom In">
        <FaExpand />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition cursor-pointer"
        title="Settings">
        <FiSettings />
      </Button>
    </div>
  );
};

export default Toolbar;
