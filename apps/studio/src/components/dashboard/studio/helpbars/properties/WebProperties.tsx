import { type WorkflowStep } from '@/models/workflow';
import PropertyItem from './PropertyItem';

type WebDomainPropertiesProps = {
  step: WorkflowStep;
  onUpdate: (property: string, value: any) => void;
  variables?: string[];
};

const WebDomainProperties = ({ step, onUpdate, variables = [] }: WebDomainPropertiesProps) => {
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
      {['click', 'type', 'waitForSelector', 'scrape', 'keyPress'].includes(action as string) && (
        <div className="space-y-4">
          <PropertyItem
            label="Selector Value"
            type="text"
            value={c.selector || ''}
            onChange={(value) => onUpdate('config.selector', value)}
            placeholder={
              c.selectorType === 'text' || c.selectorType === 'custom'
                ? "e.g. Sign In or Submit or any text anywhere on screen"
                : "e.g. button.submit or //*[@id='username']"
            }
          />
          <PropertyItem
            label="Selector Type"
            type="select"
            value={c.selectorType || 'css'}
            onChange={(value) => onUpdate('config.selectorType', value)}
            options={[
              { label: 'CSS Selector', value: 'css' },
              { label: 'XPath', value: 'xpath' },
              { label: 'Text / Contains Text', value: 'text' },
              { label: 'Custom / Text Match', value: 'custom' },
              { label: 'ID', value: 'id' },
              { label: 'Name', value: 'name' },
              { label: 'Link Text', value: 'linkText' },
              { label: 'Tag Name', value: 'tagName' },
              { label: 'Class Name', value: 'className' },
            ]}
          />
        </div>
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

      {/* Web KeyPress Configuration */}
      {action === 'keyPress' && (
        <PropertyItem
          label="Keys (JSON Array)"
          type="text"
          value={c.keys ? JSON.stringify(c.keys) : '[]'}
          onChange={(value: any) => {
            try {
              const p = JSON.parse(String(value));
              if (Array.isArray(p)) onUpdate('config.keys', p);
            } catch {
              // ignore incomplete JSON while typing
            }
          }}
          placeholder='["control", "a"] or ["enter"]'
        />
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
              } catch {
              // ignore incomplete JSON while typing
            }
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

      {/* Scrape Configuration */}
      {action === 'scrape' && (
        <PropertyItem
          label="Property to Scrape"
          type="select"
          value={c.property || 'text'}
          onChange={(value) => onUpdate('config.property', value)}
          options={[
            { label: 'Inner Text', value: 'text' },
            { label: 'HTML Content', value: 'html' },
            { label: 'XHTML / Outer HTML', value: 'xhtml' },
            { label: 'Input Value', value: 'value' },
            { label: 'Link URL (href)', value: 'href' },
            { label: 'Image URL (src)', value: 'src' },
          ]}
        />
      )}

      {/* Shared Result Handling (Save As) */}
      {['evaluate', 'screenshot', 'scrape'].includes(action as string) && (
        <div className="space-y-4">
          {variables.length > 0 && (
            <PropertyItem
              label="Save Result To Variable"
              type="select"
              value={variables.includes(c.saveAs) ? c.saveAs : (c.saveAs ? 'custom' : '')}
              onChange={(value) => {
                if (value === 'custom') {
                  onUpdate('config.saveAs', '');
                } else {
                  onUpdate('config.saveAs', value);
                }
              }}
              options={[
                { label: '-- Select Variable --', value: '' },
                ...variables.map(v => ({ label: v, value: v })),
                { label: 'Create new variable...', value: 'custom' }
              ]}
            />
          )}
          {(variables.length === 0 || c.saveAs === 'custom' || !variables.includes(c.saveAs)) && (
            <PropertyItem
              label="Variable Name to Save As"
              type="text"
              value={c.saveAs === 'custom' ? '' : c.saveAs || ''}
              onChange={(value) => onUpdate('config.saveAs', value)}
              placeholder="e.g. page_data"
            />
          )}
        </div>
      )}
    </div>
  );
};

export default WebDomainProperties;
