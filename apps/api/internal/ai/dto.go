package ai

type ChatRequest struct {
	Message         string      `json:"message"`
	CurrentWorkflow interface{} `json:"currentWorkflow,omitempty"`
}

type ChatResponse struct {
	Content   string         `json:"content"`
	HasAction bool           `json:"hasAction"`
	Steps     []WorkflowStep `json:"steps,omitempty"`
}