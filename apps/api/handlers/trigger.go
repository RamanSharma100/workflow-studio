package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
)

type TriggerRequest struct {
	AgentID  string          `json:"agent_id"`
	Workflow json.RawMessage `json:"workflow"`
}

func TriggerHandler(w http.ResponseWriter, r *http.Request) {
	fmt.Println("TriggerHandler called")
	var req TriggerRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid request", http.StatusBadRequest)
		return
	}

	ch, ok := subscribers[req.AgentID]
	if !ok {
		http.Error(w, "Agent not connected", http.StatusNotFound)
		return
	}

	ch <- string(req.Workflow)
	w.Write([]byte("Workflow sent"))
}
