package studio

type ExecutionStatus struct {
	RunnerID   string `json:"runner_id"`
	AgentID    string `json:"agent_id,omitempty"`
	WorkflowID string `json:"workflow_id"`
	StepID     string `json:"step_id"`
	Status     string `json:"status"`
	Message    string `json:"message"`
	Screenshot string `json:"screenshot,omitempty"`
}
