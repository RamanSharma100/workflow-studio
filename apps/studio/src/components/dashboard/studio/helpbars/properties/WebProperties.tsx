import {
  type WorkflowStep,
  //   type WorkflowWebDomain,
  //   WorkflowWebDomainSchema,
} from '@/models/workflow';

type WebDomainPropertiesProps = {
  step: WorkflowStep;
};

const WebDomainProperties = (props: WebDomainPropertiesProps) => {
  return <div className="space-y-4">{JSON.stringify(props.step)}</div>;
};

export default WebDomainProperties;
