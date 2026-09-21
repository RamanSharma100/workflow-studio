package workflows

import "time"

type Workflow struct {
	ID            string        `json:"id"`
	UserID        string        `json:"userId"`
	Name          string        `json:"name"`
	Description   string        `json:"description"`
	Data          []interface{} `json:"data"`
	LastRunAt     *time.Time    `json:"lastRunAt,omitempty"`
	LastRunStatus *string       `json:"lastRunStatus,omitempty"`
	CreatedAt     time.Time     `json:"createdAt"`
	UpdatedAt     time.Time     `json:"updatedAt"`
}

type WorkflowNode struct {
	ID         string          `json:"id"`
	WorkflowID string          `json:"workflowId,omitempty"`
	Type       string          `json:"type"`
	Name       string          `json:"name"`
	Config     interface{}     `json:"config,omitempty"`
	Position   interface{}     `json:"position,omitempty"`
	CreatedAt  time.Time       `json:"createdAt,omitempty"`
}

type WorkflowEdge struct {
	ID           string    `json:"id"`
	WorkflowID   string    `json:"workflowId,omitempty"`
	SourceNodeID string    `json:"sourceNodeId"`
	TargetNodeID string    `json:"targetNodeId"`
	SourceHandle *string   `json:"sourceHandle,omitempty"`
	TargetHandle *string   `json:"targetHandle,omitempty"`
	CreatedAt    time.Time `json:"createdAt,omitempty"`
}

