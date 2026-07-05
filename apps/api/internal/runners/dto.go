package runners

import (
	"encoding/json"
	"time"
)

type TriggerRequest struct {
	Workflow  json.RawMessage `json:"workflow"`
	SessionID string          `json:"session_id"`
	AgentIDs  []string        `json:"agent_ids,omitempty"`
}

type RunnerDTO struct {
	ID         string                 `json:"id"`
	Name       string                 `json:"name"`
	Status     string                 `json:"status"`
	OS         []string               `json:"os"`
	LastSeenAt time.Time              `json:"last_seen_at"`
	Meta       map[string]interface{} `json:"runner_meta,omitempty"`
}

type TriggerResponse struct {
	Message    string   `json:"message"`
	RunnerID   string   `json:"runner_id"`
	SessionID  string   `json:"session_id"`
	AgentIDs   []string `json:"agent_ids,omitempty"`
	AgentCount int      `json:"agent_count"`
}

type InitRunnerEvent struct {
	Type         string `json:"type"`
	RunnerTempID string `json:"runner_temp_id"`
	TempID       string `json:"temp_id,omitempty"`
}

type RegisterRequiredEvent struct {
	Type     string `json:"type"`
	RunnerID string `json:"runner_id"`
}

type LoginRequiredEvent struct {
	Type     string `json:"type"`
	RunnerID string `json:"runner_id"`
}

type LoginSuccessEvent struct {
	Type     string `json:"type"`
	Token    string `json:"token"`
	RunnerID string `json:"runner_id"`
}

type ConfirmRunnerRequest struct {
	RunnerTempID string `json:"runner_temp_id"`
	TempID       string `json:"temp_id,omitempty"`
	RunnerID     string `json:"runner_id"`
}

type AuthResponse struct {
	RunnerID string `json:"runner_id"`
	Token    string `json:"token"`
}
