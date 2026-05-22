package runners

import (
	"fmt"
	"net/http"
	"server/middleware"
	"time"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{
		service,
	}
}

func (h *Handler) Stream(w http.ResponseWriter, r *http.Request) {
	runnerId := r.URL.Query().Get("runner_id")

	if runnerId == "" {
		http.Error(w, "runner_id is required", http.StatusBadRequest)
		return
	}

	fmt.Println("Runner connected:", runnerId)

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")

	flusher, ok := w.(http.Flusher)

	if !ok {
		http.Error(w, "Streaming unsupported", http.StatusInternalServerError)
		return
	}

	ch := make(chan string, 10)

	h.service.Connect(runnerId, ch)

	defer func() {
		h.service.Disconnect(runnerId)
		fmt.Println("Runner disconnected:", runnerId)
	}()

	refreshToken := r.Context().Value(middleware.ContextKey("runner_rtoken"))
	isResponseServed := r.Context().Value(middleware.ContextKey("isResponseServed"))
	accessToken := r.Context().Value(middleware.ContextKey("runner_atoken"))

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
	ticker := time.NewTicker(10 * time.Minute) // send ping after every 10 min
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			fmt.Fprintf(w, "event: ping\n")
			fmt.Fprintf(w, "data: %s\n\n", BuildPingEvent())
			flusher.Flush()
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

func (h *Handler) Heartbeat(w http.ResponseWriter, r *http.Request) {
	runnerId := r.Context().Value(middleware.ContextKey("runner_id"))

	if runnerId == nil {
		http.Error(w, "runner_id is required", http.StatusBadRequest)
		return
	}

	ok := h.service.Heartbeat(runnerId.(string))

	if ok {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte(`{"ok": true}`))
	}
}
