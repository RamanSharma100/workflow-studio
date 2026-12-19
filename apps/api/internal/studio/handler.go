package studio

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
	"time"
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

func (h *Handler) WorkflowStatusPollHandler(
	w http.ResponseWriter,
	r *http.Request,
) {
	workflowID := r.URL.Query().Get("workflow_id")
	afterStr := r.URL.Query().Get("after")

	var afterID int64
	if afterStr != "" {
		if parsed, err := strconv.ParseInt(afterStr, 10, 64); err == nil {
			afterID = parsed
		}
	}

	events := h.service.GetStatusesSince(workflowID, afterID)

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("Cache-Control", "no-store")
	_ = json.NewEncoder(w).Encode(map[string]interface{}{
		"events": events,
	})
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
	keepalive := time.NewTicker(25 * time.Second)
	defer keepalive.Stop()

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

		case <-keepalive.C:
			fmt.Fprintf(w, "event: ping\ndata: {}\n\n")
			flusher.Flush()

		case <-ctx.Done():
			return
		}
	}
}
