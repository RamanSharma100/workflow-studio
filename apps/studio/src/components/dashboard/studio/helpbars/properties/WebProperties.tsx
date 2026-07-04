import { type WorkflowStep } from '@/models/workflow';
import PropertyItem from './PropertyItem';

type WebDomainPropertiesProps = {
  step: WorkflowStep;
  onUpdate: (property: string, value: any) => void;
};

const WebDomainProperties = ({ step, onUpdate }: WebDomainPropertiesProps) => {
  const { action, config } = step;
  const c: any = config || {};

  return (
    <div className="space-y-4 pt-2">
      {/* Navigation Configuration */}
      {action === 'navigate' && (
        <PropertyItem
          label="Destination URL"
          type="text"
          value={c.url || ''}
          onChange={(value) => onUpdate('config.url', value)}
          placeholder="https://example.com"
        />
      )}

      {/* Selector-based Actions (Click, Type, Wait, etc.) */}
      {['click', 'type', 'waitForSelector'].includes(action as string) && (
        <PropertyItem
          label="CSS Selector"
          type="text"
          value={c.selector || ''}
          onChange={(value) => onUpdate('config.selector', value)}
          placeholder="e.g. button.submit or #username"
        />
      )}

      {/* Timeout for Waiting */}
      {action === 'waitForSelector' && (
        <PropertyItem
          label="Timeout (ms)"
          type="number"
          value={c.timeoutMs || 15000}
          onChange={(v: any) => onUpdate('config.timeoutMs', Number(v))}
          placeholder="15000"
        />
      )}

      {/* Typing Configuration */}
      {action === 'type' && (
        <div className="space-y-4">
          <PropertyItem
            label="Text to Type"
            type="text"
            value={c.text || ''}
            onChange={(value) => onUpdate('config.text', value)}
            placeholder="Enter text..."
          />
          <PropertyItem
            label="Clear Field Before Typing"
            type="checkbox"
            value={c.clear ?? true}
            onChange={(value) => onUpdate('config.clear', value)}
          />
        </div>
      )}

      {/* Evaluate Scripting */}
      {action === 'evaluate' && (
        <div className="space-y-4">
          <PropertyItem
            label="JavaScript Script"
            type="text"
            value={c.script || ''}
            onChange={(value) => onUpdate('config.script', value)}
            placeholder="() => document.title"
          />
          <PropertyItem
            label="Script Arguments (JSON Array)"
            type="text"
            value={c.args ? JSON.stringify(c.args) : '[]'}
            onChange={(value) => {
              try {
                const p = JSON.parse(String(value));
                if (Array.isArray(p)) onUpdate('config.args', p);
              } catch (e) {}
            }}
            placeholder="[1, 2, 3]"
          />
        </div>
      )}

      {/* Screenshot Configuration */}
      {action === 'screenshot' && (
        <PropertyItem
          label="Capture Full Page"
          type="checkbox"
          value={c.fullPage || false}
          onChange={(value) => onUpdate('config.fullPage', value)}
        />
      )}

      {/* Shared Result Handling (Save As) */}
      {['evaluate', 'screenshot'].includes(action as string) && (
        <PropertyItem
          label="Save Result To Variable"
          type="text"
          value={c.saveAs || ''}
          onChange={(value) => onUpdate('config.saveAs', value)}
          placeholder="e.g. page_data"
        />
      )}
    </div>
  );
};

export default WebDomainProperties;
