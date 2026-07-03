package agents

import "time"

type Agent struct {
	ID           string     `json:"id" db:"id"`
	RunnerID     string     `json:"runner_id" db:"runner_id"`
	Name         string     `json:"name" db:"name"`
	OS           []string   `json:"os" db:"os"`
	Active       bool       `json:"active" db:"active"`
	TokenHash    *string    `json:"-" db:"token_hash"`
	RefreshToken *string    `json:"-" db:"refresh_token"`
	ExpiresAt    *time.Time `json:"expires_at,omitempty" db:"expires_at"`
	Revoked      bool       `json:"revoked" db:"revoked"`
	CreatedAt    time.Time  `json:"created_at" db:"created_at"`
	UpdatedAt    time.Time  `json:"updated_at" db:"updated_at"`
}

type CreateAgentRequest struct {
	Name string   `json:"name"`
	OS   []string `json:"os"`
}

type UpdateAgentRequest struct {
	Name   *string  `json:"name,omitempty"`
	OS     []string `json:"os,omitempty"`
	Active *bool    `json:"active,omitempty"`
}

type AgentResponse struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	OS        []string  `json:"os"`
	Active    bool      `json:"active"`
	Revoked   bool      `json:"revoked"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

func (a *Agent) ToResponse() AgentResponse {
	return AgentResponse{
		ID:        a.ID,
		Name:      a.Name,
		OS:        a.OS,
		Active:    a.Active,
		Revoked:   a.Revoked,
		CreatedAt: a.CreatedAt,
		UpdatedAt: a.UpdatedAt,
	}
}
