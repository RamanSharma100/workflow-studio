package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"log"

	"net/http"
	"server/db"
	"server/middleware"
	"server/utils"
	"time"

	"github.com/gorilla/mux"
	"github.com/jackc/pgx/v5"
)

type Workflow struct {
	ID          string    `json:"id"`
	UserID      string    `json:"userId"`
	Name        string    `json:"name"`
	Type        string        `json:"type"` // Kept for backwards compatibility if needed, but DB doesn't have it
	Description string        `json:"description"`
	Data          []interface{} `json:"data"` // Corresponds to jsonb[] in DB
	LastRunAt     *time.Time    `json:"lastRunAt,omitempty"`
	LastRunStatus *string       `json:"lastRunStatus,omitempty"`
	CreatedAt     time.Time     `json:"createdAt"`
	UpdatedAt     time.Time     `json:"updatedAt"`
}

func CreateWorkflowHandler(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	var payload struct {
		Name        string        `json:"name"`
		Description string        `json:"description"`
		Data        []interface{} `json:"data"`
	}

	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, "Invalid payload", http.StatusBadRequest)
		return
	}

	if payload.Name == "" {
		payload.Name = "New Workflow"
	}

	workflow := Workflow{
		UserID:      userID,
		Name:        payload.Name,
		Description: payload.Description,
		Data:        payload.Data,
		CreatedAt:   time.Time{}, // DB assigns
		UpdatedAt:   time.Time{}, // DB assigns
	}

	err := db.Pool.QueryRow(context.Background(), `
		INSERT INTO workflows (name, description, user_id, data)
		VALUES ($1, $2, $3, $4)
		RETURNING id, created_at, updated_at, last_run_at, last_run_status
	`, workflow.Name, workflow.Description, workflow.UserID, workflow.Data).Scan(
		&workflow.ID, &workflow.CreatedAt, &workflow.UpdatedAt, &workflow.LastRunAt, &workflow.LastRunStatus)

	if err != nil {
		log.Println("Error creating workflow:", err)
		http.Error(w, "Error saving workflow", http.StatusInternalServerError)
		return
	}

	// Invalidate cache
	utils.AppCache.Delete("workflows_" + userID)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusCreated)
	json.NewEncoder(w).Encode(workflow)
}

func ListWorkflowsHandler(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	log.Printf("🔍 ListWorkflowsHandler: userID=%s\n", userID)

	cacheKey := "workflows_" + userID

	/* Temporarily disabling cache to ensure real-time accuracy during development
	if cachedData, found := utils.AppCache.Get(cacheKey); found {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("X-Cache", "HIT")
		w.Write(cachedData.([]byte))
		return
	} */


	rows, err := db.Pool.Query(context.Background(), `
		SELECT id, user_id, name, description, data, created_at, updated_at, last_run_at, last_run_status
		FROM workflows
		WHERE user_id = $1
		ORDER BY created_at DESC
	`, userID)
	if err != nil {
		http.Error(w, "Error fetching workflows", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	list := make([]Workflow, 0)
	for rows.Next() {
		var wf Workflow
		var description *string
		var wfData []interface{}
		err := rows.Scan(&wf.ID, &wf.UserID, &wf.Name, &description, &wfData, &wf.CreatedAt, &wf.UpdatedAt, &wf.LastRunAt, &wf.LastRunStatus)
		if err != nil {
			log.Println("Error scanning workflow:", err)
			continue
		}
		if description != nil {
			wf.Description = *description
		}
		if wfData != nil {
			wf.Data = wfData
		} else {
			wf.Data = []interface{}{}
		}
		log.Printf("🔍 Found workflow: id=%s, name=%s, user_id=%s\n", wf.ID, wf.Name, wf.UserID)
		list = append(list, wf)
	}

	log.Printf("🔍 ListWorkflowsHandler: returning %d workflows\n", len(list))

	data, err := json.Marshal(list)
	if err != nil {
		http.Error(w, "Error generating response", http.StatusInternalServerError)
		return
	}

	// Store in cache for 5 minutes
	utils.AppCache.Set(cacheKey, data, 5*time.Minute)

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("X-Cache", "MISS")
	w.Write(data)
}

func GetWorkflowHandler(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	vars := mux.Vars(r)
	workflowID := vars["id"]

	cacheKey := "workflow_" + workflowID

	if cachedData, found := utils.AppCache.Get(cacheKey); found {
		w.Header().Set("Content-Type", "application/json")
		w.Header().Set("X-Cache", "HIT")
		w.Write(cachedData.([]byte))
		return
	}

	var wf Workflow
	var description *string
	var wfData []interface{}

	err := db.Pool.QueryRow(context.Background(), `
		SELECT id, user_id, name, description, data, created_at, updated_at, last_run_at, last_run_status
		FROM workflows
		WHERE id = $1 AND user_id = $2
	`, workflowID, userID).Scan(&wf.ID, &wf.UserID, &wf.Name, &description, &wfData, &wf.CreatedAt, &wf.UpdatedAt, &wf.LastRunAt, &wf.LastRunStatus)

	if err != nil {
		if err == pgx.ErrNoRows {
			http.Error(w, "Workflow not found", http.StatusNotFound)
		} else {
			log.Println("Error fetching workflow:", err)
			http.Error(w, "Error fetching workflow", http.StatusInternalServerError)
		}
		return
	}

	if description != nil {
		wf.Description = *description
	}
	if wfData != nil {
		wf.Data = wfData
	} else {
		wf.Data = []interface{}{}
	}

	data, err := json.Marshal(wf)
	if err != nil {
		http.Error(w, "Error generating response", http.StatusInternalServerError)
		return
	}

	// Store in cache
	utils.AppCache.Set(cacheKey, data, 5*time.Minute)

	w.Header().Set("Content-Type", "application/json")
	w.Header().Set("X-Cache", "MISS")
	w.Write(data)
}

func UpdateWorkflowHandler(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	vars := mux.Vars(r)
	workflowID := vars["id"]

	var payload struct {
		Name          *string        `json:"name"`
		Description   *string        `json:"description"`
		Data          *[]interface{} `json:"data"`
		LastRunStatus *string        `json:"lastRunStatus"`
	}

	if err := json.NewDecoder(r.Body).Decode(&payload); err != nil {
		http.Error(w, "Invalid payload", http.StatusBadRequest)
		return
	}

	var wf Workflow
	var description *string
	var wfData []interface{}

	query := `
		UPDATE workflows
		SET name = COALESCE($1, name),
			description = COALESCE($2, description),
			data = COALESCE($3, data),
			last_run_status = COALESCE($4, last_run_status),
			last_run_at = CASE WHEN $4 IS NOT NULL THEN NOW() ELSE last_run_at END,
			updated_at = NOW()
		WHERE id = $5 AND user_id = $6
		RETURNING id, user_id, name, description, data, created_at, updated_at, last_run_at, last_run_status
	`

	err := db.Pool.QueryRow(context.Background(), query,
		payload.Name, payload.Description, payload.Data, payload.LastRunStatus, workflowID, userID).
		Scan(&wf.ID, &wf.UserID, &wf.Name, &description, &wfData, &wf.CreatedAt, &wf.UpdatedAt, &wf.LastRunAt, &wf.LastRunStatus)

	if err != nil {
		if err == pgx.ErrNoRows {
			http.Error(w, "Workflow not found", http.StatusNotFound)
		} else {
			log.Println("Error updating workflow:", err)
			http.Error(w, "Error updating workflow", http.StatusInternalServerError)
		}
		return
	}

	if description != nil {
		wf.Description = *description
	}
	if wfData != nil {
		wf.Data = wfData
	} else {
		wf.Data = []interface{}{}
	}

	// Invalidate caches
	utils.AppCache.Delete("workflows_" + userID)
	utils.AppCache.Delete("workflow_" + workflowID)

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(wf)
}

func DeleteWorkflowHandler(w http.ResponseWriter, r *http.Request) {
	userID, ok := r.Context().Value(middleware.ContextKey("userID")).(string)
	if !ok || userID == "" {
		http.Error(w, "Unauthorized", http.StatusUnauthorized)
		return
	}

	vars := mux.Vars(r)
	workflowID := vars["id"]

	ct, err := db.Pool.Exec(context.Background(), `
		DELETE FROM workflows WHERE id = $1 AND user_id = $2
	`, workflowID, userID)

	if err != nil || ct.RowsAffected() == 0 {
		http.Error(w, "Error deleting workflow or not found", http.StatusNotFound)
		return
	}

	// Invalidate caches
	utils.AppCache.Delete("workflows_" + userID)
	utils.AppCache.Delete("workflow_" + workflowID)

	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(http.StatusNoContent)
}

func DebugListAllWorkflowsHandler(w http.ResponseWriter, req *http.Request) {
	if db.Pool == nil {
		http.Error(w, "DB not Poolected", http.StatusInternalServerError)
		return
	}
	rows, err := db.Pool.Query(context.Background(), `
		SELECT id, user_id, name, description FROM workflows
	`)
	if err != nil {
		fmt.Println("❌ Raw DB Debug Query failed:", err)
		http.Error(w, "Query failed", http.StatusInternalServerError)
		return
	}
	defer rows.Close()

	var results []map[string]interface{}
	for rows.Next() {
		var id, uid, name string
		var desc *string
		rows.Scan(&id, &uid, &name, &desc)
		results = append(results, map[string]interface{}{"id": id, "user_id": uid, "name": name, "description": desc})
	}
	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(results)
}

