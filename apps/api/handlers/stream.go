package handlers

import (
	"fmt"
	"net/http"
)

var subscribers = make(map[string]chan string)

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

	ch := make(chan string)
	subscribers[agentID] = ch

	defer func() {
		delete(subscribers, agentID)
		close(ch)
	}()

	flusher, _ := w.(http.Flusher)
	for msg := range ch {
		fmt.Fprintf(w, "data: %s\n\n", msg)
		flusher.Flush()
	}
}
