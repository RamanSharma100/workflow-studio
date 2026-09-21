package workflows

import (
	"encoding/json"
	"net/http"

	"server/middleware"

	"github.com/gorilla/mux"
)

func CreateWorkflowHandler(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID := r.Context().
		Value(middleware.ContextKey("userID")).(string)

	var req CreateWorkflowRequest

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid payload", http.StatusBadRequest)
		return
	}

	workflow, err := CreateWorkflow(
		r.Context(),
		userID,
		req,
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")

	w.WriteHeader(http.StatusCreated)

	json.NewEncoder(w).Encode(workflow)
}

func ListWorkflowsHandler(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID := r.Context().
		Value(middleware.ContextKey("userID")).(string)

	nodeType := r.URL.Query().Get("nodeType")

	workflows, err := ListWorkflows(
		r.Context(),
		userID,
		nodeType,
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(workflows)
}

func GetNodeAnalyticsHandler(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID := r.Context().
		Value(middleware.ContextKey("userID")).(string)

	analytics, err := GetNodeAnalytics(
		r.Context(),
		userID,
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(analytics)
}


func GetWorkflowHandler(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID := r.Context().
		Value(middleware.ContextKey("userID")).(string)

	workflowID := mux.Vars(r)["id"]

	workflow, err := GetWorkflow(
		r.Context(),
		userID,
		workflowID,
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusNotFound)
		return
	}

	json.NewEncoder(w).Encode(workflow)
}

func UpdateWorkflowHandler(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID := r.Context().
		Value(middleware.ContextKey("userID")).(string)

	workflowID := mux.Vars(r)["id"]

	var req UpdateWorkflowRequest

	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		http.Error(w, "invalid payload", http.StatusBadRequest)
		return
	}

	workflow, err := UpdateWorkflow(
		r.Context(),
		userID,
		workflowID,
		req,
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(workflow)
}

func DeleteWorkflowHandler(
	w http.ResponseWriter,
	r *http.Request,
) {

	userID := r.Context().
		Value(middleware.ContextKey("userID")).(string)

	workflowID := mux.Vars(r)["id"]

	err := DeleteWorkflow(
		r.Context(),
		userID,
		workflowID,
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func DebugListAllWorkflowsHandler(
	w http.ResponseWriter,
	r *http.Request,
) {

	workflows, err := DebugListAllWorkflows(
		r.Context(),
	)

	if err != nil {
		http.Error(w, err.Error(), http.StatusInternalServerError)
		return
	}

	json.NewEncoder(w).Encode(workflows)
}
