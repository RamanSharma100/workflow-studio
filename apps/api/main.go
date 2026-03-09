package main

import (
	"log"
	"net/http"
	"os"

	"server/db"
	"server/handlers"
	"server/middleware"

	"github.com/gorilla/mux"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()
	db.Init()

	r := mux.NewRouter()

	r.Methods(http.MethodOptions).HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		w.WriteHeader(http.StatusNoContent)
	})

	api := r.PathPrefix("/api").Subrouter()
	api.Use(corsMiddleware)

	protected_agent := api.PathPrefix("/agent").Subrouter()
	protected_agent.Use(func(h http.Handler) http.Handler {
		return middleware.ValidateAgentToken(db.Conn, h)
	})
	protected_agent.HandleFunc("/stream", handlers.StreamHandler).Methods(http.MethodGet)

	protected_main := api.PathPrefix("").Subrouter()
	protected_main.Use(func(next http.Handler) http.Handler {
		return middleware.ValidateUserToken(db.Conn, next)
	})

	protected_main.HandleFunc("/agent/trigger", handlers.TriggerHandler).Methods(http.MethodPost)
	protected_main.HandleFunc("/agent/confirm", handlers.ConfirmAgent).Methods(http.MethodPost)
	
	// Workflow API Endpoints
	protected_main.HandleFunc("/workflows", handlers.CreateWorkflowHandler).Methods(http.MethodPost)
	protected_main.HandleFunc("/workflows", handlers.ListWorkflowsHandler).Methods(http.MethodGet)
	protected_main.HandleFunc("/workflows/{id}", handlers.GetWorkflowHandler).Methods(http.MethodGet)
	protected_main.HandleFunc("/workflows/{id}", handlers.UpdateWorkflowHandler).Methods(http.MethodPut, http.MethodPatch)
	protected_main.HandleFunc("/workflows/{id}", handlers.DeleteWorkflowHandler).Methods(http.MethodDelete)

	api.HandleFunc("/agent/init", handlers.InitAgent).Methods(http.MethodGet)
	api.HandleFunc("/logs", handlers.LogsHandler).Methods(http.MethodPost)

	r.HandleFunc("/health", handlers.HealthHandler).Methods(http.MethodGet)

	r.NotFoundHandler = http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		w.WriteHeader(http.StatusNotFound)
		w.Write([]byte(`{"error":"Route not found"}`))
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Println("Server listening on port", port)
	log.Fatal(http.ListenAndServe(":"+port, r))
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, DELETE")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
		next.ServeHTTP(w, r)
	})
}
