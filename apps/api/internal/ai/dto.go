package ai

type ChatHistoryItem struct {
	Role    string `json:"role"`
	Content string `json:"content"`
}

type ChatRequest struct {
	Message         string            `json:"message"`
	CurrentWorkflow interface{}       `json:"currentWorkflow,omitempty"`
	Mode            string            `json:"mode,omitempty"`
	History         []ChatHistoryItem `json:"history,omitempty"`
	ExecutionErrors []string          `json:"executionErrors,omitempty"`
}

type ChatResponse struct {
	Content            string         `json:"content"`
	HasAction          bool           `json:"hasAction"`
	Steps              []WorkflowStep `json:"steps,omitempty"`
	FollowUpQuestions  []string       `json:"followUpQuestions,omitempty"`
	NeedsClarification bool           `json:"needsClarification,omitempty"`
}
