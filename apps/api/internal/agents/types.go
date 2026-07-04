package agents

import "time"

type Agent struct {
	ID           string                 `json:"id" db:"id"`
	RunnerID     string                 `json:"runner_id" db:"runner_id"`
	Name         string                 `json:"name" db:"name"`
	Description  string                 `json:"description" db:"description"`
	Type         string                 `json:"type" db:"type"`
	Status       string                 `json:"status" db:"status"`
	Enabled      bool                   `json:"enabled" db:"enabled"`
	Capabilities []any                  `json:"capabilities" db:"capabilities"`
	Metadata     map[string]interface{} `json:"metadata" db:"metadata"`
	CreatedAt    time.Time              `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time              `json:"updated_at" db:"updated_at"`
}

type CreateAgentRequest struct {
	Name         string                 `json:"name"`
	Description  string                 `json:"description,omitempty"`
	Type         string                 `json:"type,omitempty"`
	Enabled      *bool                  `json:"enabled,omitempty"`
	Capabilities []any                  `json:"capabilities,omitempty"`
	Metadata     map[string]interface{} `json:"metadata,omitempty"`
}

type UpdateAgentRequest struct {
	Name        *string `json:"name,omitempty"`
	Description *string `json:"description,omitempty"`
	Enabled     *bool   `json:"enabled,omitempty"`
}

type AgentResponse struct {
	ID           string                 `json:"id"`
	Name         string                 `json:"name"`
	Description  string                 `json:"description"`
	Type         string                 `json:"type"`
	Status       string                 `json:"status"`
	Enabled      bool                   `json:"enabled"`
	Capabilities []any                  `json:"capabilities"`
	Metadata     map[string]interface{} `json:"metadata"`
	CreatedAt    time.Time              `json:"created_at"`
	UpdatedAt    time.Time              `json:"updated_at"`
}

func (a *Agent) ToResponse() AgentResponse {
	return AgentResponse{
		ID:           a.ID,
		Name:         a.Name,
		Description:  a.Description,
		Type:         a.Type,
		Status:       a.Status,
		Enabled:      a.Enabled,
		Capabilities: a.Capabilities,
		Metadata:     a.Metadata,
		CreatedAt:    a.CreatedAt,
		UpdatedAt:    a.UpdatedAt,
	}
}
