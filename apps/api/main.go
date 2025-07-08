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

	api.HandleFunc("/agent/init", handlers.InitAgent).Methods(http.MethodGet)
	api.HandleFunc("/agent/confirm", handlers.ConfirmAgent).Methods(http.MethodPost)

	protected := api.PathPrefix("").Subrouter()
	protected.Use(func(h http.Handler) http.Handler {
		return middleware.ValidateAgentToken(db.Conn, h)
	})
	protected.HandleFunc("/stream", handlers.StreamHandler).Methods(http.MethodGet)
	protected.HandleFunc("/trigger", handlers.TriggerHandler).Methods(http.MethodPost)
	api.HandleFunc("/logs", handlers.LogsHandler).Methods(http.MethodPost)

	r.HandleFunc("/health", handlers.HealthHandler).Methods(http.MethodGet)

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
