package handlers

import (
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"time"

	"server/db"
)

type SSEEvent struct {
	Type   string `json:"type"`
	TempID string `json:"agent_temp_id"`
}

var tempAgents = make(map[string]chan string)

func InitAgent(w http.ResponseWriter, r *http.Request) {
	flusher, _ := w.(http.Flusher)
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Connection", "keep-alive")

	println("StreamInit called")

	tempID := fmt.Sprintf("agent_%d", rand.Intn(100000))
	ch := make(chan string)
	tempAgents[tempID] = ch

	event := SSEEvent{Type: "register_required", TempID: tempID}
	payload, _ := json.Marshal(event)
	fmt.Fprintf(w, "event: register_required\ndata: %s\n\n", payload)
	flusher.Flush()

	select {
	case response := <-ch:
		fmt.Fprintf(w, "event: registered\ndata: %s\n\n", response)
		flusher.Flush()
	case <-time.After(60 * time.Second):
		fmt.Fprintf(w, "event: timeout\ndata: {}\n\n")
		delete(tempAgents, tempID)
	}
}

func ConfirmAgent(w http.ResponseWriter, r *http.Request) {
	type Req struct {
		TempID string `json:"temp_id"`
		UserID string `json:"user_id"`
	}

	var body Req
	json.NewDecoder(r.Body).Decode(&body)

	agentID := fmt.Sprintf("agent_%d", rand.Intn(1000000))
	token := fmt.Sprintf("token_%d", rand.Intn(99999999))

	// check if the agent already exists
	var exists bool

	err := db.Conn.QueryRow(r.Context(), `SELECT EXISTS (SELECT 1 FROM agents WHERE agent_id = $1)`, agentID).Scan(&exists)
	if err != nil {
		http.Error(w, "Database error", http.StatusInternalServerError)
		return
	}

	if exists {
		http.Error(w, "Agent already exists", http.StatusConflict)
		return
	}

	db.Conn.Exec(r.Context(), `
		INSERT INTO agents (agent_id, user_id, token)
		VALUES ($1, $2, $3)
		ON CONFLICT (agent_id) DO NOTHING
	`, agentID, body.UserID, token)

	msg := fmt.Sprintf(`{"agent_id": "%s", "token": "%s"}`, agentID, token)
	if ch, ok := tempAgents[body.TempID]; ok {
		ch <- msg
		delete(tempAgents, body.TempID)
	}
}
