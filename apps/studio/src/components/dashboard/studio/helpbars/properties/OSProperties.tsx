import { type WorkflowStep } from '@/models/workflow';
import PropertyItem from './PropertyItem';

type OSDomainPropertiesProps = {
  step: WorkflowStep;
  onUpdate: (property: string, value: any) => void;
};

const OSDomainProperties = ({ step, onUpdate }: OSDomainPropertiesProps) => {
  const { config, action } = step;
  const c: any = config || {};

  return (
    <div className="space-y-4 pt-2">
      {/* Application Launching */}
      {action === 'open' && (
        <>
          <PropertyItem
            label="Application Path / Name"
            type="text"
            value={c.app || ''}
            onChange={(value: any) => onUpdate('config.app', value)}
            placeholder="e.g. notepad.exe or Calculator"
          />
          <PropertyItem
              label="Arguments (JSON Array)"
              type="text"
              value={c.args ? JSON.stringify(c.args) : '[]'}
              onChange={(value: any) => {
                try {
                  const p = JSON.parse(value);
                  if (Array.isArray(p)) onUpdate('config.args', p);
                } catch {
                  // ignore incomplete JSON while typing
                }
              }}
              placeholder='["--flag", "value"]'
          />
        </>
      )}

      {/* Window Focusing */}
      {action === 'focus' && (
          <PropertyItem
              label="Window Title to Focus"
              type="text"
              value={c.title || ''}
              onChange={(value: any) => onUpdate('config.title', value)}
              placeholder="e.g. Untitled - Notepad"
          />
      )}

      {/* Shell Commands */}
      {action === 'runCommand' && (
        <>
          <PropertyItem
            label="Shell Command"
            type="text"
            value={c.command || ''}
            onChange={(value: any) => onUpdate('config.command', value)}
            placeholder="e.g. echo 'Hello World'"
          />
          <PropertyItem
              label="Arguments (JSON Array)"
              type="text"
              value={c.args ? JSON.stringify(c.args) : '[]'}
              onChange={(value: any) => {
                try {
                  const p = JSON.parse(value);
                  if (Array.isArray(p)) onUpdate('config.args', p);
                } catch {
                  // ignore incomplete JSON while typing
                }
              }}
              placeholder='["--verbose"]'
          />
        </>
      )}

      {/* Global Contextual Typing */}
      {['type', 'keyPress'].includes(action as string) && (
        <PropertyItem
          label={action === 'type' ? 'Text to Emulate' : 'Keys (JSON Array)'}
          type="text"
          value={action === 'type' ? (c.text || '') : (c.keys ? JSON.stringify(c.keys) : '[]')}
          onChange={(value: any) => {
            if (action === 'type') {
              onUpdate('config.text', value);
            } else {
              try {
                const p = JSON.parse(value);
                if (Array.isArray(p)) onUpdate('config.keys', p);
              } catch {
                // ignore incomplete JSON while typing
              }
            }
          }}
          placeholder={action === 'type' ? 'Enter text...' : '["control", "c"]'}
        />
      )}

      {/* Precision Wait */}
      {action === 'wait' && (
        <PropertyItem
          label="Execution Pause (ms)"
          type="number"
          value={c.ms || 1000}
          onChange={(value: any) => onUpdate('config.ms', Number(value))}
          placeholder="1000"
        />
      )}

      {/* Mouse Interaction */}
      {action === 'click' && (
          <div className="space-y-4">
               <div className="grid grid-cols-2 gap-4">
                    <PropertyItem
                        label="Screen X"
                        type="number"
                        value={c.x || 0}
                        onChange={(value: any) => onUpdate('config.x', Number(value))}
                    />
                    <PropertyItem
                        label="Screen Y"
                        type="number"
                        value={c.y || 0}
                        onChange={(value: any) => onUpdate('config.y', Number(value))}
                    />
               </div>

               <div className="space-y-1.5 px-0.5">
                    <label className="text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                         Mouse Button
                    </label>
                    <select
                        value={c.button || 'left'}
                        onChange={(e) => onUpdate('config.button', e.target.value)}
                        className="w-full px-3 py-2 rounded-lg text-sm bg-gray-50 dark:bg-gray-900 border border-transparent hover:border-gray-200 dark:hover:border-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-primary-500/20 outline-none">
                        <option value="left">Left</option>
                        <option value="right">Right</option>
                        <option value="middle">Middle</option>
                    </select>
                </div>
          </div>
      )}
    </div>
  );
};

export default OSDomainProperties;
