package handlers

import (
	"encoding/json"
	"fmt"
	"net/http"
	"sync"
)

type ExecutionStatus struct {
	AgentID    string `json:"agent_id"`
	WorkflowID string `json:"workflow_id"`
	StepID     string `json:"step_id"`
	Status     string `json:"status"` // "idle", "running", "completed", "failed"
	Message    string `json:"message"`
}


var (
	studioSubscribers = make(map[chan string]bool)
	studioMu          sync.Mutex
)

// WorkflowStatusHandler handles status updates from the Runner
func WorkflowStatusHandler(w http.ResponseWriter, r *http.Request) {
	var status ExecutionStatus
	if err := json.NewDecoder(r.Body).Decode(&status); err != nil {
		http.Error(w, "Invalid status payload", http.StatusBadRequest)
		return
	}

	fmt.Printf("STATUS [%s] Step %s: %s\n", status.WorkflowID, status.StepID, status.Status)

	// Broadcast to all connected Studio clients
	msg, _ := json.Marshal(status)
	BroadcastToStudio(string(msg))

	w.Write([]byte("Status received and broadcasted"))
}

// StudioStreamHandler handles SSE connections from the Web Client
func StudioStreamHandler(w http.ResponseWriter, r *http.Request) {
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	w.Header().Set("Access-Control-Allow-Origin", "*")

	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(w, "Streaming unsupported", http.StatusInternalServerError)
		return
	}

	ch := make(chan string, 100)
	
	studioMu.Lock()
	studioSubscribers[ch] = true
	studioMu.Unlock()

	defer func() {
		studioMu.Lock()
		delete(studioSubscribers, ch)
		studioMu.Unlock()
		close(ch)
	}()

	// Send initial ping
	fmt.Fprintf(w, "event: connected\ndata: \"Ready\"\n\n")
	flusher.Flush()

	ctx := r.Context()
	for {
		select {
		case msg, ok := <-ch:
			if !ok {
				return
			}
			fmt.Fprintf(w, "data: %s\n\n", msg)
			flusher.Flush()
		case <-ctx.Done():
			return
		}
	}
}

// BroadcastToStudio sends a message to all active Studio connections
func BroadcastToStudio(message string) {
	studioMu.Lock()
	defer studioMu.Unlock()

	for ch := range studioSubscribers {
		select {
		case ch <- message:
		default:
			// Buffer full, skip
		}
	}
}
