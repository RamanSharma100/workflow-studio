package main

import (
	"log"
	"net/http"
	"os"

	"server/config"
	"server/db"
	"server/handlers"
	"server/middleware"

	"github.com/gorilla/mux"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()
	db.Init()

	err := config.InitJWKS()
	if err != nil {
		log.Fatal("Failed to init JWKS:", err)
	}

	r := mux.NewRouter()

	api := r.PathPrefix("/api").Subrouter()

	protected_agent := api.PathPrefix("/agent").Subrouter()
	protected_agent.Use(middleware.ValidateAgentToken(db.Pool))
	protected_agent.HandleFunc("/stream", handlers.StreamHandler).Methods(http.MethodGet)
	protected_agent.HandleFunc("/heartbeat", handlers.AgentHeartbeatHandler).Methods(http.MethodPost)

	protected_main := api.PathPrefix("").Subrouter()
	protected_main.Use(middleware.ValidateUserToken(db.Pool))
	protected_main.Use(middleware.AttachAgentContext(db.Pool))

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
	api.Handle("/workflow/status", middleware.ValidateAgentToken(db.Pool)(http.HandlerFunc(handlers.WorkflowStatusHandler))).Methods(http.MethodPost)
	api.HandleFunc("/studio/stream", handlers.StudioStreamHandler).Methods(http.MethodGet)

	// TODO: AI Assistant and MCP Routes
	api.HandleFunc("/chat/gemini", handlers.GeminiChatHandler).Methods(http.MethodPost)
	api.HandleFunc("/mcp", handlers.MCPHandler).Methods(http.MethodPost, http.MethodGet)
	api.HandleFunc("/mcp/sse", handlers.MCPSSEHandler).Methods(http.MethodGet)
	api.HandleFunc("/debug/workflows", handlers.DebugListAllWorkflowsHandler).Methods(http.MethodGet)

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
	// Wrap entire router with CORS
	log.Fatal(http.ListenAndServe(":"+port, corsMiddleware(r)))
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		// Get the origin from the request
		origin := r.Header.Get("Origin")

		// Set CORS headers
		if origin != "" {
			w.Header().Set("Access-Control-Allow-Origin", origin)
		} else {
			w.Header().Set("Access-Control-Allow-Origin", "*")
		}

		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, PATCH, OPTIONS, HEAD")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey, Accept, Origin")
		w.Header().Set("Access-Control-Max-Age", "3600")

		// Handle preflight OPTIONS request
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusOK)
			return
		}

		next.ServeHTTP(w, r)
	})
}
