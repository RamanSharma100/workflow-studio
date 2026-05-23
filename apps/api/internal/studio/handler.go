package studio

import (
	"encoding/json"
	"fmt"
	"net/http"
)

type Handler struct {
	service  *Service
	registry *Registry
}

func NewHandler(
	service *Service,
	registry *Registry,
) *Handler {
	return &Handler{
		service:  service,
		registry: registry,
	}
}

func (h *Handler) WorkflowStatusHandler(
	w http.ResponseWriter,
	r *http.Request,
) {
	var status ExecutionStatus

	if err := json.NewDecoder(r.Body).
		Decode(&status); err != nil {
		http.Error(
			w,
			"Invalid status payload",
			http.StatusBadRequest,
		)
		return
	}

	if err := h.service.
		BroadcastWorkflowStatus(status); err != nil {
		http.Error(
			w,
			"Failed to broadcast status",
			http.StatusInternalServerError,
		)
		return
	}

	w.Header().
		Set("Content-Type", "application/json")
	w.Write([]byte(`{"success":true}`))
}

func (h *Handler) StreamHandler(
	w http.ResponseWriter,
	r *http.Request,
) {
	w.Header().
		Set("Content-Type", "text/event-stream")
	w.Header().
		Set("Cache-Control", "no-cache")
	w.Header().
		Set("Connection", "keep-alive")
	w.Header().
		Set("Access-Control-Allow-Origin", "*")

	flusher, ok := w.(http.Flusher)
	if !ok {
		http.Error(
			w,
			"Streaming unsupported",
			http.StatusInternalServerError,
		)
		return
	}

	ch := make(chan string, 100)

	h.registry.Add(ch)
	defer h.registry.Remove(ch)

	fmt.Fprintf(
		w,
		"event: %s\ndata: \"Ready\"\n\n",
		EventConnected,
	)

	flusher.Flush()
	ctx := r.Context()

	for {
		select {
		case msg, ok := <-ch:
			if !ok {
				return
			}

			fmt.Fprintf(
				w,
				"event: %s\n",
				EventWorkflowStatus,
			)

			fmt.Fprintf(
				w,
				"data: %s\n\n",
				msg,
			)

			flusher.Flush()

		case <-ctx.Done():
			return
		}
	}
}
