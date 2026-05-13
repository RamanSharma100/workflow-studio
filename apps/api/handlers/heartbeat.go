package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"server/db"
	"time"
)

type HeartbeatRequest struct {
	AgentID string `json:"agent_id"`
}

func AgentHeartbeatHandler(w http.ResponseWriter, r *http.Request) {
	var req HeartbeatRequest

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "Invalid body", http.StatusBadRequest)
		return
	}

	if req.AgentID == "" {
		http.Error(w, "Missing agent_id", http.StatusBadRequest)
		return
	}

	_, err := db.Pool.Exec(
		context.Background(),
		`
		UPDATE agents
		SET
			last_seen_at = $1,
			status = 'online'
		WHERE name = $2 AND revoked = false
	`,
		time.Now(),
		req.AgentID,
	)

	if err != nil {
		fmt.Println("Failed to update heartbeat for agent", req.AgentID, ":", err)
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	w.Write([]byte(`{"ok": true}`))
}
