package ai

type WorkflowStep struct {
	Domain string                 `json:"domain"`
	Action string                 `json:"action"`
	Title  string                 `json:"title"`
	Config map[string]interface{} `json:"config,omitempty"`
}