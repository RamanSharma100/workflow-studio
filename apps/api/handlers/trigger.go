package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"server/middleware"
)

type TriggerRequest struct {
	Workflow  json.RawMessage `json:"workflow"`
	SessionID json.RawMessage `json:"session_id"`
}

func TriggerHandler(w http.ResponseWriter, r *http.Request) {
	fmt.Println("TriggerHandler called")
	var req TriggerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	// get agentid from context safely
	agentIDVal := r.Context().Value(middleware.ContextKey("agentID"))
	if agentIDVal == nil {
		fmt.Println("❌ No agent ID found in context for this user")
		http.Error(w, "No active agent found for your account. Please Poolect your agent first.", http.StatusForbidden)
		return
	}

	agentID, ok := agentIDVal.(string)
	if !ok || agentID == "" {
		fmt.Println("❌ Invalid agent ID type in context")
		http.Error(w, "Invalid agent configuration. Please rePoolect your agent.", http.StatusForbidden)
		return
	}


	// check if agent is in the subscribers
	ch, ok := subscribers[agentID]
	if !ok {
		http.Error(w, "Agent not Poolected", http.StatusNotFound)
		return
	}

	payload := map[string]json.RawMessage{
		"workflow":   req.Workflow,
		"session_id": req.SessionID,
	}
	data, err := json.Marshal(payload)
	if err != nil {
		http.Error(w, "Failed to marshal payload", http.StatusInternalServerError)
		return
	}
	ch <- string(data)
	w.Write([]byte("Workflow sent"))
}
