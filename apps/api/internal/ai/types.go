package ai

type WorkflowStep struct {
	ID       string                 `json:"id,omitempty"`
	ParentID string                 `json:"parentId,omitempty"`
	Domain   string                 `json:"domain"`
	Action   string                 `json:"action"`
	Title    string                 `json:"title"`
	Config   map[string]interface{} `json:"config,omitempty"`
	OnFail   string                 `json:"onFail,omitempty"`
	Children []WorkflowStep         `json:"children,omitempty"`
}
