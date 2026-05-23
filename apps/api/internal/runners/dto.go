package runners

import "encoding/json"

type TriggerRequest struct {
	Workflow  json.RawMessage `json:"workflow"`
	SessionID json.RawMessage `json:"session_id"`
}

type InitRunnerEvent struct {
	Type   string `json:"type"`
	TempID string `json:"temp_id"`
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
	TempID   string `json:"temp_id"`
	RunnerID string `json:"runner_id"`
}

type AuthResponse struct {
	RunnerID string `json:"runner_id"`
	Token    string `json:"token"`
}
