package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"server/middleware"
)

type TriggerRequest struct {
	Workflow json.RawMessage `json:"workflow"`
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

	ch <- string(req.Workflow)
	w.Write([]byte("Workflow sent"))
}
