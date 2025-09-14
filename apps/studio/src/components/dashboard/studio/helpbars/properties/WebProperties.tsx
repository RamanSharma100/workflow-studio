import {
  type WorkflowStep,
  //   type WorkflowWebDomain,
  //   WorkflowWebDomainSchema,
} from '@/models/workflow';
import PropertyItem from './PropertyItem';
import { Input } from '@/shared';

type WebDomainPropertiesProps = {
  step: WorkflowStep;
};

const WebDomainProperties = (props: WebDomainPropertiesProps) => {
  const {
    step: { config },
  } = props;
  const cKeys = Object.keys(config || {});
  return (
    <div className="space-y-4">
      {cKeys.includes('fullPage') && (
        <>
          <PropertyItem
            label="Full Page"
            type="checkbox"
            value={config['fullPage'] as boolean}
            onChange={(value) => console.log('value changed', value)}
          />
        </>
      )}

      {JSON.stringify(props.step)}
    </div>
  );
};

export default WebDomainProperties;
