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
import { Button } from '../../../../shared';

const Toolbar = () => {
  return (
    <div className="grid grid-cols-9 w-full">
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Add Node">
        <FiPlus />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Save Workflow">
        <FaSave />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Run Workflow">
        <FaPlay />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Undo Last Action">
        <FaUndo />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Redo Last Action">
        <FaRedo />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Reset Workflow">
        <FaSearchMinus />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Zoom Out">
        <FaSearchPlus />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Zoom In">
        <FaExpand />
      </Button>
      <Button
        variant="icon"
        className="hover:bg-gray-200 transition"
        title="Settings">
        <FiSettings />
      </Button>
    </div>
  );
};

export default Toolbar;
