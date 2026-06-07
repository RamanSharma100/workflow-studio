package mcp

import (
	"encoding/json"
	"fmt"
	"net/http"
	"time"
)

type Handler struct {
	service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{
		service: service,
	}
}

func (h *Handler) Handle(
	w http.ResponseWriter,
	r *http.Request,
) {

	if r.Method == http.MethodGet {

		w.Header().Set(
			"Content-Type",
			"application/json",
		)

		json.NewEncoder(w).Encode(map[string]interface{}{
			"name":    "Workflow Studio MCP Server",
			"version": "1.0.0",
			"status":  "experimental",
		})

		return
	}

	var req Request

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {

		http.Error(
			w,
			"invalid mcp request",
			http.StatusBadRequest,
		)

		return
	}

	resp := h.service.Handle(req)

	w.Header().Set(
		"Content-Type",
		"application/json",
	)

	json.NewEncoder(w).Encode(resp)
}

func (h *Handler) SSE(
	w http.ResponseWriter,
	r *http.Request,
) {

	flusher, ok := w.(http.Flusher)

	if !ok {
		http.Error(
			w,
			"stream unsupported",
			http.StatusInternalServerError,
		)

		return
	}

	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")

	ticker := time.NewTicker(30 * time.Second)

	defer ticker.Stop()

	ctx := r.Context()

	for {
		select {

		case <-ticker.C:

			fmt.Fprintf(
				w,
				"event: ping\ndata: {}\n\n",
			)

			flusher.Flush()

		case <-ctx.Done():
			return
		}
	}
}
