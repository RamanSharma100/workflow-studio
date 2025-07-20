import { useState } from 'react';
import { useWorkflowTree } from '../../../hooks/useWorkflowTree';
import { AddNodePopup } from './AddNodePopup';
import { NodeTree } from './NodeTree';
import type { WorkflowStep } from '../../../types/workflow';
import axios from 'axios';
import useAuth from '../../../hooks/useAuth';
import { Button } from '../../../shared';

const WorkflowStudio = () => {
  const { session } = useAuth();
  const { nodes, addNode } = useWorkflowTree();
  const [showModal, setShowModal] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);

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

  return (
    <div className="container">
      <Button
        className="button"
        onClick={() => {
          setParentId(null);
          setShowModal(true);
        }}>
        + Add Root Step
      </Button>

      {nodes.map((node: WorkflowStep) => (
        <NodeTree
          key={node.id}
          node={node}
          onAddChild={(id) => {
            setParentId(id);
            setShowModal(true);
          }}
        />
      ))}

      {showModal && (
        <AddNodePopup
          onSave={(step: Omit<WorkflowStep, 'id'>) => addNode(parentId, step)}
          onClose={() => setShowModal(false)}
        />
      )}

      {nodes.length > 0 && (
        <button
          className="button"
          onClick={() => {
            triggerWorkflow();
          }}>
          ▶️ Run Workflow
        </button>
      )}
    </div>
  );
};

export default WorkflowStudio;
