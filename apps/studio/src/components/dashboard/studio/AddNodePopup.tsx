import { useState } from 'react';
import type { WorkflowType, WorkflowStep } from '../../../types/workflow';

type Props = {
  onSave: (step: Omit<WorkflowStep, 'id'>) => void;
  onClose: () => void;
};

export const AddNodePopup = ({ onSave, onClose }: Props) => {
  const [type, setType] = useState<WorkflowType>('click');
  const [selector, setSelector] = useState('');
  const [value, setValue] = useState('');
  const [time, setTime] = useState(1000);

  const handleSubmit = () => {
    const step: Omit<WorkflowStep, 'id'> = {
      type,
      ...(type === 'click' || type === 'input' ? { selector } : {}),
      ...(type === 'input' ? { value } : {}),
      ...(type === 'wait' ? { time } : {}),
    };
    onSave(step);
    onClose();
  };

  return (
    <div className="modal">
      <div className="modal-content">
        <h3>Add Workflow Step</h3>

        <label>Type:</label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as WorkflowType)}>
          <option value="click">Click</option>
          <option value="input">Input</option>
          <option value="wait">Wait</option>
        </select>

        {(type === 'click' || type === 'input') && (
          <>
            <label>Selector:</label>
            <input
              value={selector}
              onChange={(e) => setSelector(e.target.value)}
            />
          </>
        )}

        {type === 'input' && (
          <>
            <label>Value:</label>
            <input value={value} onChange={(e) => setValue(e.target.value)} />
          </>
        )}

        {type === 'wait' && (
          <>
            <label>Time (ms):</label>
            <input
              type="number"
              value={time}
              onChange={(e) => setTime(Number(e.target.value))}
            />
          </>
        )}

        <div className="modal-actions">
          <button onClick={handleSubmit}>✅ Save</button>
          <button onClick={onClose}>❌ Cancel</button>
        </div>
      </div>
    </div>
  );
};
