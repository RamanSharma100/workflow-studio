package agents

import (
	"encoding/json"
	"errors"
	"net/http"

	"server/middleware"

	"github.com/gorilla/mux"
	"github.com/jackc/pgx/v5"
)

type Handler struct {
	service *Service
}

func NewHandler(
	service *Service,
) *Handler {
	return &Handler{
		service: service,
	}
}

func (h *Handler) List(
	w http.ResponseWriter,
	r *http.Request,
) {

	runnerID, ok := r.Context().
		Value(middleware.ContextKey("runnerID")).(string)
	runnerUUID, ok := r.Context().
		Value(middleware.ContextKey("runnerUUID")).(string)

	if !ok || (runnerID == "" && runnerUUID == "") {
		http.Error(
			w,
			"unauthorized",
			http.StatusUnauthorized,
		)
		return
	}

	agents, err := h.service.List(
		r.Context(),
		runnerUUID,
	)

	if err != nil {
		http.Error(
			w,
			err.Error(),
			http.StatusInternalServerError,
		)
		return
	}

	w.Header().Set(
		"Content-Type",
		"application/json",
	)

	json.NewEncoder(w).Encode(agents)
}

func (h *Handler) Get(
	w http.ResponseWriter,
	r *http.Request,
) {

	runnerID, ok := r.Context().
		Value(middleware.ContextKey("runnerID")).(string)

	if !ok || runnerID == "" {
		http.Error(
			w,
			"unauthorized",
			http.StatusUnauthorized,
		)
		return
	}

	id := mux.Vars(r)["id"]

	agent, err := h.service.Get(
		r.Context(),
		runnerID,
		id,
	)

	if err != nil {
		if err.Error() == "agent not found" {
			http.Error(
				w,
				err.Error(),
				http.StatusNotFound,
			)
			return
		}

		http.Error(
			w,
			err.Error(),
			http.StatusInternalServerError,
		)

		return
	}

	w.Header().Set("Content-Type", "application/json")

	json.NewEncoder(w).Encode(agent)
}

func (h *Handler) Create(
	w http.ResponseWriter,
	r *http.Request,
) {

	var req CreateAgentDTO

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(
			w,
			"invalid request body",
			http.StatusBadRequest,
		)
		return
	}

	runnerID := req.RunnerID
	if runnerID == "" {
		if val, ok := r.Context().Value(middleware.ContextKey("runnerID")).(string); ok {
			runnerID = val
		}
	}

	if runnerID == "" {
		http.Error(
			w,
			"runner_id is required",
			http.StatusBadRequest,
		)
		return
	}

	agent, err := h.service.Create(
		r.Context(),
		runnerID,
		req,
	)

	if err != nil {
		http.Error(
			w,
			err.Error(),
			http.StatusBadRequest,
		)
		return
	}

	w.Header().Set(
		"Content-Type",
		"application/json",
	)

	w.WriteHeader(http.StatusCreated)

	json.NewEncoder(w).Encode(agent)
}

func (h *Handler) Update(
	w http.ResponseWriter,
	r *http.Request,
) {

	runnerID, ok := r.Context().
		Value(middleware.ContextKey("runnerID")).(string)

	if !ok || runnerID == "" {
		http.Error(
			w,
			"unauthorized",
			http.StatusUnauthorized,
		)
		return
	}

	id := mux.Vars(r)["id"]

	var req UpdateAgentDTO

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(
			w,
			"invalid request body",
			http.StatusBadRequest,
		)
		return
	}

	agent, err := h.service.Update(
		r.Context(),
		runnerID,
		id,
		req,
	)

	if err != nil {
		if err.Error() == "agent not found" {
			http.Error(
				w,
				err.Error(),
				http.StatusNotFound,
			)
			return
		}

		http.Error(
			w,
			err.Error(),
			http.StatusBadRequest,
		)

		return
	}

	w.Header().Set(
		"Content-Type",
		"application/json",
	)

	json.NewEncoder(w).Encode(agent)
}

func (h *Handler) Delete(
	w http.ResponseWriter,
	r *http.Request,
) {

	runnerID, ok := r.Context().
		Value(middleware.ContextKey("runnerID")).(string)

	if !ok || runnerID == "" {
		http.Error(
			w,
			"unauthorized",
			http.StatusUnauthorized,
		)
		return
	}

	id := mux.Vars(r)["id"]

	err := h.service.Delete(
		r.Context(),
		runnerID,
		id,
	)

	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			http.Error(
				w,
				"agent not found",
				http.StatusNotFound,
			)
			return
		}

		http.Error(
			w,
			err.Error(),
			http.StatusInternalServerError,
		)

		return
	}

	w.WriteHeader(http.StatusNoContent)
}
