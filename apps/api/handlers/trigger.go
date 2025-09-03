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

	// get agentid from context
	agentID := r.Context().Value(middleware.ContextKey("agentID")).(string)

	if agentID == "" {
		http.Error(w, "Agent not found with this account", http.StatusBadRequest)
		return
	}

	// check if agent is in the subscribers
	ch, ok := subscribers[agentID]
	if !ok {
		http.Error(w, "Agent not connected", http.StatusNotFound)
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
