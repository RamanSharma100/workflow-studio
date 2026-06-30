package runners

import "encoding/json"

type TriggerRequest struct {
	Workflow  json.RawMessage `json:"workflow"`
	SessionID json.RawMessage `json:"session_id"`
	AgentIDs  json.RawMessage `json:"agent_ids,omitempty"`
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
