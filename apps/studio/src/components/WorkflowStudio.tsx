import { useState } from 'react';
import { useWorkflowTree } from '../hooks/useWorkflowTree';
import { AddNodePopup } from './AddNodePopup';
import { NodeTree } from './NodeTree';
import type { WorkflowStep } from '../types/workflow';
import axios from 'axios';

const WorkflowStudio = () => {
  const { nodes, addNode } = useWorkflowTree();
  const [showModal, setShowModal] = useState(false);
  const [parentId, setParentId] = useState<string | null>(null);

  const triggerWorkflow = async () => {
    // const { data } = await supabase.auth.getSession();
    // const token = data.session?.access_token;

    const res = await axios.post(
      'http://localhost:8080/api/trigger',
      {
        agent_id: 'my_agent_123',
        workflow: {
          id: 'root',
          type: 'group',
          children: [
            {
              id: '1',
              type: 'click',
              selector: '#submit',
            },
            {
              id: '2',
              type: 'input',
              selector: '#name',
              value: 'Raman Sharma',
            },
            {
              id: '3',
              type: 'wait',
              time: 2000,
            },
          ],
        },
      },
      {
        headers: {
          'Content-Type': 'application/json',
          // Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log('Trigger response:', res.data);

    const txt = res.data.text || res.data;
    console.log('Trigger response:', txt);
  };

  return (
    <div className="container">
      <h1 className="header">Workflow Tree Studio</h1>

      <button
        className="button"
        onClick={() => {
          setParentId(null);
          setShowModal(true);
        }}>
        ➕ Add Root Step
      </button>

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
