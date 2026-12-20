package routes

import (
	"log"
	"net/http"
	"os"

	"server/handlers"
	"server/middleware"
	"server/internal/signaling"
	routes_agents "server/routes/agents"
	routes_ai "server/routes/ai"
	routes_auth "server/routes/auth"
	routes_mcp "server/routes/mcp"
	routes_runner "server/routes/runner"
	routes_studio "server/routes/studio"
	routes_workflow "server/routes/workflow"

	"github.com/gorilla/mux"
)

func Load() {
	r := mux.NewRouter()

	r.HandleFunc("/health", func(
		w http.ResponseWriter,
		r *http.Request,
	) {
		w.Write([]byte("OK"))
	})

	api := r.PathPrefix("/api").Subrouter()

	api.HandleFunc("/logs", handlers.LogsHandler).Methods(http.MethodPost)

	signalingHub := signaling.NewHub()
	signalingHandler := signaling.NewHandler(signalingHub)
	api.HandleFunc("/agent/signal", signalingHandler.SignalHandler)
	api.HandleFunc("/agents/signal", signalingHandler.SignalHandler)

	routes_auth.RegisterRoutes(api)
	routes_runner.RegisterRoutes(api)
	routes_workflow.RegisterRoutes(api)
	routes_studio.RegisterRoutes(api)
	routes_ai.RegisterRoutes(api)
	routes_mcp.RegisterRoutes(api)
	routes_agents.RegisterRoutes(api)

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
	log.Fatal(http.ListenAndServe(":"+port, middleware.CorsMiddleware(r)))
}
