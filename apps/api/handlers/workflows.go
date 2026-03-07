package handlers

import (
	"encoding/json"
	"net/http"
	"server/utils"
	"time"
)

type Workflow struct {
	ID          string    `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Type        string    `json:"type"`
	CreatedAt   time.Time `json:"createdAt"`
}

// In-memory dummy persistence for workflows since DB schema is not yet available
var mockWorkflows = make(map[string]Workflow)

func CreateWorkflowHandler(w http.ResponseWriter, r *http.Request) {
	var payload struct {
		Name        string `json:"name"`
		Description string `json:"description"`
		Type        string `json:"type"`
	}

	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, "Invalid payload", http.StatusBadRequest)
		return
	}

	workflow := Workflow{
		ID:          time.Now().Format("20060102150405"), // pseudo-random ID
		Name:        payload.Name,
		Description: payload.Description,
		Type:        payload.Type,
		CreatedAt:   time.Now(),
	}

	// Save to DB (mock memory here)
	mockWorkflows[workflow.ID] = workflow

	// ALWAYS invalidate cache when state changes
	utils.AppCache.Delete("all_workflows")

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(workflow)
}

func ListWorkflowsHandler(w http.ResponseWriter, r *http.Request) {
	// First, check cache
	if cachedData, found := utils.AppCache.Get("all_workflows"); found {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("X-Cache", "HIT")
		w.Write(cachedData.([]byte))
		return
	}

	// Else, build response from DB (mock DB)
	list := make([]Workflow, 0, len(mockWorkflows))
	for _, wf := range mockWorkflows {
		list = append(list, wf)
	}

	data, err := json.Marshal(list)
	if err != nil {
		http.Error(w, "Error generating response", http.StatusInternalServerError)
		return
	}

	// Store in cache for 5 minutes
	utils.AppCache.Set("all_workflows", data, 5*time.Minute)

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("X-Cache", "MISS")
	w.Write(data)
}
