import { type WorkflowStep } from '@/models/workflow';
import PropertyItem from './PropertyItem';

type LogicDomainPropertiesProps = {
  step: WorkflowStep;
  onUpdate: (property: string, value: any) => void;
  variables?: string[];
};

const LogicDomainProperties = ({ step, onUpdate, variables = [] }: LogicDomainPropertiesProps) => {
  const { action, config } = step;
  const c: any = config || {};

  const variableOptions = [
    { label: '-- Select Variable --', value: '' },
    ...Array.from(new Set([...variables, ...(c.leftVar && c.leftVar !== 'custom' ? [c.leftVar] : [])])).map(v => ({ label: v, value: v })),
    { label: 'Custom variable...', value: 'custom' }
  ];

  const operatorOptions = [
    { label: 'Equals (==)', value: '==' },
    { label: 'Not Equals (!=)', value: '!=' },
    { label: 'Contains', value: 'contains' },
    { label: 'Does Not Contain', value: 'not_contains' },
    { label: 'Greater Than (>)', value: '>' },
    { label: 'Less Than (<)', value: '<' },
    { label: 'Greater or Equal (>=)', value: '>=' },
    { label: 'Less or Equal (<=)', value: '<=' },
  ];

  return (
    <div className="space-y-4 pt-2">
      {/* Condition (If) Configuration */}
      {action === 'if' && (
        <div className="space-y-4">
          <div className="space-y-3 p-3.5 rounded-2xl border border-border bg-surface shadow-sm">
            <h4 className="text-xs font-bold text-text uppercase tracking-wider">Condition Builder</h4>
            <PropertyItem
              label="Left Variable"
              type="select"
              value={variables.includes(c.leftVar) ? c.leftVar : (c.leftVar ? 'custom' : '')}
              onChange={(value) => {
                if (value === 'custom') {
                  onUpdate('config', {
                    ...c,
                    leftVar: 'custom'
                  });
                } else {
                  const left = value ? `variables.${value}` : '';
                  const op = c.operator || '==';
                  const right = c.rightVal || '';
                  onUpdate('config', {
                    ...c,
                    leftVar: value,
                    expression: left ? `${left} ${op} ${right}` : ''
                  });
                }
              }}
              options={variableOptions}
            />
            {(c.leftVar === 'custom' || (!variables.includes(c.leftVar) && c.leftVar)) && (
              <PropertyItem
                label="Custom Variable Name"
                type="text"
                value={c.customLeftVar || (c.leftVar === 'custom' ? '' : c.leftVar) || ''}
                onChange={(value) => {
                  const left = value ? `variables.${value}` : '';
                  const op = c.operator || '==';
                  const right = c.rightVal || '';
                  onUpdate('config', {
                    ...c,
                    leftVar: value,
                    customLeftVar: value,
                    expression: left ? `${left} ${op} ${right}` : ''
                  });
                }}
                placeholder="e.g. link or counter"
              />
            )}
            <PropertyItem
              label="Operator"
              type="select"
              value={c.operator || '=='}
              onChange={(value) => {
                const currentLeft = c.leftVar === 'custom' ? c.customLeftVar : c.leftVar;
                const left = currentLeft ? `variables.${currentLeft}` : '';
                const op = value;
                const right = c.rightVal || '';
                onUpdate('config', {
                  ...c,
                  operator: value,
                  expression: left ? `${left} ${op} ${right}` : ''
                });
              }}
              options={operatorOptions}
            />
            <PropertyItem
              label="Compare Value"
              type="text"
              value={c.rightVal || ''}
              onChange={(value) => {
                const currentLeft = c.leftVar === 'custom' ? c.customLeftVar : c.leftVar;
                const left = currentLeft ? `variables.${currentLeft}` : '';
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
          <PropertyItem
            label="Condition Expression"
            type="text"
            value={c.expression || ''}
            onChange={(value) => onUpdate('config.expression', value)}
            placeholder="e.g. variables.counter < 5"
          />
        </div>
      )}

      {/* Loop Configuration */}
      {action === 'loop' && (
        <div className="space-y-4">
          <PropertyItem
            label="Loop Type"
            type="select"
            value={c.loopType || 'times'}
            onChange={(value) => {
              // Set appropriate defaults for selected loop type in a single update
              if (value === 'times') {
                onUpdate('config', {
                  ...c,
                  loopType: value,
                  times: c.times || 3,
                });
              } else if (value === 'while') {
                onUpdate('config', {
                  ...c,
                  loopType: value,
                  expression: c.expression || 'variables.counter < 5',
                });
              } else if (value === 'forEach') {
                onUpdate('config', {
                  ...c,
                  loopType: value,
                  iterator: c.iterator || 'variables.items',
                  itemVar: c.itemVar || 'item',
                });
              }
            }}
            options={[
              { label: 'Fixed Count (Times)', value: 'times' },
              { label: 'Condition (While)', value: 'while' },
              { label: 'Array Iterate (For Each)', value: 'forEach' },
            ]}
          />

          {/* Count Input for Times */}
          {c.loopType === 'times' && (
            <PropertyItem
              label="Number of Iterations"
              type="number"
              value={c.times || 3}
              onChange={(value: any) => onUpdate('config.times', Number(value))}
              placeholder="3"
            />
          )}

          {/* Condition Expression for While */}
          {c.loopType === 'while' && (
            <div className="space-y-4">
              <div className="space-y-3 p-3.5 rounded-2xl border border-border bg-surface shadow-sm">
                <h4 className="text-xs font-bold text-text uppercase tracking-wider">While Condition Builder</h4>
                <PropertyItem
                  label="Left Variable"
                  type="select"
                  value={variables.includes(c.leftVar) ? c.leftVar : (c.leftVar ? 'custom' : '')}
                  onChange={(value) => {
                    if (value === 'custom') {
                      onUpdate('config', { ...c, leftVar: 'custom' });
                    } else {
                      const left = value ? `variables.${value}` : '';
                      const op = c.operator || '==';
                      const right = c.rightVal || '';
                      onUpdate('config', {
                        ...c,
                        leftVar: value,
                        expression: left ? `${left} ${op} ${right}` : ''
                      });
                    }
                  }}
                  options={variableOptions}
                />
                <PropertyItem
                  label="Operator"
                  type="select"
                  value={c.operator || '=='}
                  onChange={(value) => {
                    const currentLeft = c.leftVar === 'custom' ? c.customLeftVar : c.leftVar;
                    const left = currentLeft ? `variables.${currentLeft}` : '';
                    const op = value;
                    const right = c.rightVal || '';
                    onUpdate('config', {
                      ...c,
                      operator: value,
                      expression: left ? `${left} ${op} ${right}` : ''
                    });
                  }}
                  options={operatorOptions}
                />
                <PropertyItem
                  label="Compare Value"
                  type="text"
                  value={c.rightVal || ''}
                  onChange={(value) => {
                    const currentLeft = c.leftVar === 'custom' ? c.customLeftVar : c.leftVar;
                    const left = currentLeft ? `variables.${currentLeft}` : '';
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
              <PropertyItem
                label="While Condition Expression"
                type="text"
                value={c.expression || ''}
                onChange={(value) => onUpdate('config.expression', value)}
                placeholder="e.g. variables.counter < 5"
              />
            </div>
          )}

          {/* Collection Expression & Item Var for forEach */}
          {c.loopType === 'forEach' && (
            <div className="space-y-4">
              <PropertyItem
                label="Collection Array Variable"
                type="select"
                value={c.iterator || ''}
                onChange={(value) => onUpdate('config.iterator', value)}
                options={[
                  { label: '-- Select Variable --', value: '' },
                  ...variables.map(v => ({ label: `variables.${v}`, value: `variables.${v}` }))
                ]}
              />
              <PropertyItem
                label="Item Variable Name"
                type="text"
                value={c.itemVar || 'item'}
                onChange={(value) => onUpdate('config.itemVar', value)}
                placeholder="item"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default LogicDomainProperties;
