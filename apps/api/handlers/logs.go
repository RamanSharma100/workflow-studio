package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"

	"server/db"
)

type LogEntry struct {
	AgentID string `json:"agent_id"`
	Message string `json:"message"`
}

func LogsHandler(w http.ResponseWriter, r *http.Request) {
	var entry LogEntry
	if err := json.NewDecoder(r.Body).Decode(&entry); err != nil {
		http.Error(w, "Invalid log", http.StatusBadRequest)
		return
	}

	fmt.Printf("LOG [%s]: %s\n", entry.AgentID, entry.Message)

	if db.Pool != nil {
		db.Pool.Exec(r.Context(), `
            INSERT INTO agent_logs (agent_id, log)
            VALUES ($1, $2)
        `, entry.AgentID, entry.Message)
	}

	w.Write([]byte("Log received"))
}
