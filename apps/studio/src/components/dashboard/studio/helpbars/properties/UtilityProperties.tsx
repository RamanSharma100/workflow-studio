import { type WorkflowStep } from '@/models/workflow';
import PropertyItem from './PropertyItem';

type UtilityDomainPropertiesProps = {
  step: WorkflowStep;
  onUpdate: (property: string, value: any) => void;
};

const UtilityDomainProperties = ({ step, onUpdate }: UtilityDomainPropertiesProps) => {
  const { action, config } = step;
  const c: any = config || {};

  return (
    <div className="space-y-4 pt-2">
      {/* Precision Delay */}
      {action === 'delay' && (
        <PropertyItem
          label="Execution Delay (ms)"
          type="number"
          value={c.ms || 500}
          onChange={(value: any) => onUpdate('config.ms', Number(value))}
          placeholder="500"
        />
      )}

      {/* Dynamic Variable Assignment */}
      {action === 'setVar' && (
        <div className="space-y-4">
          <PropertyItem
            label="Target Variable Name"
            type="text"
            value={c.name || ''}
            onChange={(value: any) => onUpdate('config.name', value)}
            placeholder="e.g. user_id"
          />
          <PropertyItem
            label="Constant Value"
            type="text"
            value={c.value === undefined ? '' : String(c.value)}
            onChange={(value: any) => onUpdate('config.value', value)}
            placeholder="Enter value..."
          />
        </div>
      )}

      {/* Logical Assertions */}
      {action === 'assert' && (
        <div className="space-y-4">
          <PropertyItem
            label="Boolean Assertion Expression"
            type="text"
            value={c.expression || ''}
            onChange={(value: any) => onUpdate('config.expression', value)}
            placeholder='e.g. workflow.userId === "usr_123"'
          />
          <PropertyItem
            label="Failure Error Message"
            type="text"
            value={c.message || ''}
            onChange={(value: any) => onUpdate('config.message', value)}
            placeholder='Assertion failed'
          />
        </div>
      )}
    </div>
  );
};

export default UtilityDomainProperties;
