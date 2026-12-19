package studio

type ExecutionArtifact struct {
	Filename  string      `json:"filename"`
	Format    string      `json:"format"`
	MimeType  string      `json:"mimeType"`
	Content   string      `json:"content,omitempty"`
	Rows      interface{} `json:"rows,omitempty"`
	RowCount  int         `json:"rowCount"`
	LocalPath string      `json:"localPath,omitempty"`
}

type ExecutionStatus struct {
	EventID    int64              `json:"event_id,omitempty"`
	Timestamp  int64              `json:"timestamp,omitempty"`
	RunnerID   string             `json:"runner_id"`
	AgentID    string             `json:"agent_id,omitempty"`
	WorkflowID string             `json:"workflow_id"`
	StepID     string             `json:"step_id"`
	Status     string             `json:"status"`
	Message    string             `json:"message"`
	Screenshot string             `json:"screenshot,omitempty"`
	Data       interface{}        `json:"data,omitempty"`
	Artifact   *ExecutionArtifact `json:"artifact,omitempty"`
}
