package agents

type CreateAgentDTO struct {
	Name string   `json:"name"`
	OS   []string `json:"os"`
}

type UpdateAgentDTO struct {
	Name   *string  `json:"name,omitempty"`
	OS     []string `json:"os,omitempty"`
	Active *bool    `json:"active,omitempty"`
}

type AgentDTO struct {
	ID        string   `json:"id"`
	Name      string   `json:"name"`
	OS        []string `json:"os"`
	Active    bool     `json:"active"`
	Revoked   bool     `json:"revoked"`
	CreatedAt string   `json:"created_at"`
	UpdatedAt string   `json:"updated_at"`
}
