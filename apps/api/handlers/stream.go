package handlers

import (
	"fmt"
	"net/http"
	"server/middleware"
	"server/registeries"
)

var subscribers = make(map[string]chan string)

var agentRegistery = registeries.NewAgentRegistry()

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
		agentRegistery.Remove(agentID)
	}()

	// check if context is having refresh token
	refreshToken := r.Context().Value(middleware.ContextKey("refreshToken"))
	isResponseServed := r.Context().Value(middleware.ContextKey("isResponseServed"))
	accessToken := r.Context().Value(middleware.ContextKey("accessToken"))

	if refreshToken != nil && isResponseServed != true {
		fmt.Fprintf(w,
			"event: token_refreshed\ndata: {\"refreshToken\": \"%v\", \"accessToken\": \"%v\"}\n\n",
			refreshToken,
			accessToken,
		)
		flusher.Flush()
	}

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
