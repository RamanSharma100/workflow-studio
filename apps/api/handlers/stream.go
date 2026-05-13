package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"server/db"
	"server/middleware"
	"server/registeries"
	"time"
)

var subscribers = make(map[string]chan string)

var agentRegistery = registeries.NewAgentRegistry()

type PingEvent struct {
	Type      string `json:"type"`
	Timestamp int64  `json:"timestamp"`
}

func changeAgentStatus(agentID string, status string) {
	_, err := db.Pool.Exec(context.Background(), `UPDATE agents
		SET status = $1, last_seen_at = NOW() WHERE name = $2`, status, agentID)
	if err != nil {
		fmt.Println("Failed to update agent status for agent", agentID, ":", err)
	}
}

func StreamHandler(w http.ResponseWriter, r *http.Request) {

	agentID := r.URL.Query().Get("agent_id")
	if agentID == "" {
		http.Error(w, "Missing agent_id", http.StatusBadRequest)
		return
	}

	fmt.Println("New subscriber for agent:", agentID)

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("Access-Control-Allow-Origin", "*")
	w.Header().Set("Access-Control-Allow-Headers", "Cache-Control")

	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "Streaming unsupported", http.StatusInternalServerError)
		return
	}

	ch := make(chan string, 10)
	agentRegistery.Add(agentID, ch)

	defer func() {
		fmt.Println("Subscriber disconnected:", agentID)
		changeAgentStatus(agentID, "offline")
		agentRegistery.Remove(agentID)
	}()

	// Mark agent online immediately
	changeAgentStatus(agentID, "online")

	refreshToken := r.Context().Value(middleware.ContextKey("refreshToken"))
	isResponseServed := r.Context().Value(middleware.ContextKey("isResponseServed"))
	accessToken := r.Context().Value(middleware.ContextKey("accessToken"))

	if refreshToken != nil && isResponseServed != true {
		fmt.Fprintf(
			w,
			"event: token_refreshed\ndata: {\"refreshToken\": \"%v\", \"accessToken\": \"%v\"}\n\n",
			refreshToken,
			accessToken,
		)
		flusher.Flush()
	}

	ctx := r.Context()

	heartbeatTicker := time.NewTicker(10 * time.Minute) // Send heartbeat every 10 minutes
	defer heartbeatTicker.Stop()

	for {
		select {
		case <-heartbeatTicker.C:
			ping := PingEvent{
				Type:      "ping",
				Timestamp: time.Now().Unix(),
			}
			payload, _ := json.Marshal(ping)
			fmt.Fprintf(w, "event: ping\n")
			fmt.Fprintf(w, "data: %s\n\n", payload)
			flusher.Flush()
		case msg, ok := <-ch:
			if !ok {
				return
			}
			fmt.Fprintf(w, "data: %s\n\n", msg)
			flusher.Flush()
		case <-ctx.Done():
			_, _ = db.Pool.Exec(context.Background(), `INSERT INTO agents (name, status, last_seen_at)
				VALUES ($1, 'offline', NOW())
				ON CONFLICT (name) DO UPDATE
				SET status = 'offline', last_seen_at = NOW()
			`, agentID)
			return
		}
	}
}

func SendToAgent(agentID string, message string) bool {
	ch, exists := agentRegistery.Get(agentID)
	if !exists {
		return false
	}

	select {
	case ch <- message:
		return true
	default:
		return false
	}
}
