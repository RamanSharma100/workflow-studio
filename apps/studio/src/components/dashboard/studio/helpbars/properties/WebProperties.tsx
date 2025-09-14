import { type WorkflowStep } from '@/models/workflow';
import PropertyItem from './PropertyItem';

type WebDomainPropertiesProps = {
  step: WorkflowStep;
};

const WebDomainProperties = (props: WebDomainPropertiesProps) => {
  const {
    step: { config },
  } = props;
  const c: any = config as any;
  const cKeys = Object.keys(config || {});
  return (
    <div className="space-y-4">
      {cKeys.includes('fullPage') && (
        <PropertyItem
          label="Full Page"
          type="checkbox"
          value={c['fullPage'] || false}
          onChange={(value) => console.log('value changed', value)}
        />
      )}

      {cKeys.includes('saveAs') && (
        <PropertyItem
          label="Save As"
          type="text"
          value={c['saveAs'] || ''}
          onChange={(value) => console.log('value changed', value)}
          placeholder="screenshot"
        />
      )}

      {cKeys.includes('url') && (
        <PropertyItem
          label="URL"
          type="text"
          value={c['url'] || ''}
          onChange={(value) => console.log('value changed', value)}
          placeholder="https://example.com"
        />
      )}

      {cKeys.includes('selector') && (
        <PropertyItem
          label="Selector"
          type="text"
          value={c['selector'] || ''}
          onChange={(value) => console.log('value changed', value)}
          placeholder="e.g. div.classname"
        />
      )}

      {cKeys.includes('timeoutMs') && (
        <PropertyItem
          label="Timeout (ms)"
          type="number"
          value={c['timeoutMs'] || 15000}
          onChange={(value) => console.log('value changed', value)}
          placeholder="15000"
        />
      )}
    </div>
  );
};

export default WebDomainProperties;
