import axios from 'axios';
import { useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
// import { AddNodePopup } from './canvas/AddNodePopup';
// import { NodeTree } from './canvas/NodeTree';
// import type { WorkflowStep } from '../../../types/workflow';
import useAuth from '../../../hooks/useAuth';
import useWorkflow from '../../../hooks/useWorkflow';
import { NodeTree } from './canvas/NodeTree';
import type { WorkflowStep } from '../../../types/workflow';
import { WorkflowService } from '../../../services/workflow.service';

const WorkflowStudio = () => {
  const { session } = useAuth();
  // const [showModal, setShowModal] = useState(false);
  // const [parentId, setParentId] = useState<string | null>(null);
  const {
    state: { steps: nodes },
    dispatch,
  } = useWorkflow();

  const canvasRef = useRef<HTMLDivElement | null>(null);

  const handleAddChild = async (parentId: string) => {
    const newStep: WorkflowStep = {
      id: uuidv4(),
      type: 'empty',
      app: 'none',
      props: {
        position: {
          x: 0,
          y: 0,
        },
      },
      title: 'New Step',
      children: [],
      parentId: parentId,
    };

    await WorkflowService.addStep(newStep, nodes, dispatch);
  };

  const triggerWorkflow = async () => {
    const token = session?.access_token;

    const res = await axios.post(
      `${import.meta.env.VITE_APP_BACKEND_URL}/api/agent/trigger`,
      {
        workflow: {
          id: 'root',
          type: 'group',
          children: [
            {
              id: '1',
              type: 'open',
              src: 'chrome',
            },
            {
              id: '2',
              type: 'wait',
              time: 60 * 1000,
            },
            {
              id: '3',
              type: 'open',
              src: 'firefox',
            },
          ],
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log('Trigger response:', res.data);

    const txt = res.data.text || res.data;
    console.log('Trigger response:', txt);
  };

  const handleDragOver = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (canvasRef.current) {
      canvasRef.current.classList.add(
        'border-dashed',
        'border-2',
        'border-blue-400'
      );
    }
  };

  const handleDragLeave = () => {
    if (canvasRef.current) {
      canvasRef.current.classList.remove(
        'border-dashed',
        'border-2',
        'border-blue-400'
      );
    }
  };

  return (
    <div
      className="container relative w-full h-full overflow-y-auto pb-20"
      ref={canvasRef}
      onDragOver={handleDragOver}
      onDrop={(event) => {
        event.preventDefault();
        const nodeType = event.dataTransfer.getData('text/plain');
        console.log('Dropped node type:', nodeType);
        if (canvasRef.current) {
          canvasRef.current.classList.remove(
            'border-dashed',
            'border-2',
            'border-blue-400'
          );
        }
      }}
      onDragLeave={handleDragLeave}>
      {/* <Button
        className="button"
        onClick={() => {
          setParentId(null);
          setShowModal(true);
        }}>
        + Add Root Step
      </Button> */}

      <div className="relative w-full h-full gap-10 flex flex-col items-center pt-20 mb-20">
        {nodes.map((node: WorkflowStep) => (
          <NodeTree key={node.id} node={node} onAddChild={handleAddChild} />
        ))}
      </div>
      {/* 
      {showModal && (
        <AddNodePopup
          onSave={(step: Omit<WorkflowStep, 'id'>) => addNode(parentId, step)}
          onClose={() => setShowModal(false)}
        />
      )} */}

      {/* <Button
        className="button"
        onClick={() => {
          triggerWorkflow();
        }}>
        ▶️ Run Sample Workflow
      </Button> */}
    </div>
  );
};

export default WorkflowStudio;
