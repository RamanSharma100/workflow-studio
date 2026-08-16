import { type WorkflowStep } from '@/models/workflow';
import PropertyItem from './PropertyItem';

type UtilityDomainPropertiesProps = {
  step: WorkflowStep;
  onUpdate: (property: string, value: any) => void;
  variables?: string[];
};

const UtilityDomainProperties = ({ step, onUpdate, variables = [] }: UtilityDomainPropertiesProps) => {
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
          {variables.length > 0 && (
            <PropertyItem
              label="Target Variable"
              type="select"
              value={variables.includes(c.name) ? c.name : (c.name ? 'custom' : '')}
              onChange={(value) => {
                if (value === 'custom') {
                  onUpdate('config.name', '');
                } else {
                  onUpdate('config.name', value);
                }
              }}
              options={[
                { label: '-- Select Variable --', value: '' },
                ...variables.map(v => ({ label: v, value: v })),
                { label: 'Create new variable...', value: 'custom' }
              ]}
            />
          )}
          {(variables.length === 0 || c.name === 'custom' || !variables.includes(c.name)) && (
            <PropertyItem
              label="Variable Name"
              type="text"
              value={c.name === 'custom' ? '' : c.name || ''}
              onChange={(value) => onUpdate('config.name', value)}
              placeholder="e.g. user_id"
            />
          )}
          <PropertyItem
            label="Constant Value"
            type="text"
            value={c.value === undefined ? '' : String(c.value)}
            onChange={(value) => onUpdate('config.value', value)}
            placeholder="Enter value..."
          />
        </div>
      )}

      {/* Logical Assertions */}
      {action === 'assert' && (
        <div className="space-y-4">
          {variables.length > 0 && (
            <div className="space-y-3 p-3.5 rounded-2xl border border-border bg-surface shadow-sm">
              <h4 className="text-xs font-bold text-text uppercase tracking-wider">Assertion Builder</h4>
              <PropertyItem
                label="Left Variable"
                type="select"
                value={c.leftVar || ''}
                onChange={(value) => {
                  const left = value ? `variables.${value}` : '';
                  const op = c.operator || '==';
                  const right = c.rightVal || '';
                  onUpdate('config', {
                    ...c,
                    leftVar: value,
                    expression: left ? `${left} ${op} ${right}` : ''
                  });
                }}
                options={[
                  { label: '-- Select Variable --', value: '' },
                  ...variables.map(v => ({ label: v, value: v }))
                ]}
              />
              <PropertyItem
                label="Operator"
                type="select"
                value={c.operator || '=='}
                onChange={(value) => {
                  const left = c.leftVar ? `variables.${c.leftVar}` : '';
                  const op = value;
                  const right = c.rightVal || '';
                  onUpdate('config', {
                    ...c,
                    operator: value,
                    expression: left ? `${left} ${op} ${right}` : ''
                  });
                }}
                options={[
                  { label: 'Equals (==)', value: '==' },
                  { label: 'Not Equals (!=)', value: '!=' },
                  { label: 'Greater Than (>)', value: '>' },
                  { label: 'Less Than (<)', value: '<' },
                ]}
              />
              <PropertyItem
                label="Compare Value"
                type="text"
                value={c.rightVal || ''}
                onChange={(value) => {
                  const left = c.leftVar ? `variables.${c.leftVar}` : '';
                  const op = c.operator || '==';
                  const right = String(value);
                  onUpdate('config', {
                    ...c,
                    rightVal: value,
                    expression: left ? `${left} ${op} ${right}` : ''
                  });
                }}
                placeholder="Value or 'string'"
              />
            </div>
          )}
          <PropertyItem
            label="Boolean Assertion Expression"
            type="text"
            value={c.expression || ''}
            onChange={(value) => onUpdate('config.expression', value)}
            placeholder='e.g. variables.counter < 5'
          />
          <PropertyItem
            label="Failure Error Message"
            type="text"
            value={c.message || ''}
            onChange={(value) => onUpdate('config.message', value)}
            placeholder='Assertion failed'
          />
        </div>
      )}
    </div>
  );
};

export default UtilityDomainProperties;
