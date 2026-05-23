package studio

type ExecutionStatus struct {
	RunnerID   string `json:"runner_id"`
	WorkflowID string `json:"workflow_id"`
	StepID     string `json:"step_id"`
	Status     string `json:"status"`
	Message    string `json:"message"`
}
