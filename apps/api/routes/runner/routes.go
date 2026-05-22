package routes_runner

import (
	"net/http"
	"server/db"
	"server/internal/runners"

	"server/middleware"

	"github.com/gorilla/mux"
)

func RegisterRoutes(api *mux.Router) {
	registery := runners.NewRegistry()
	respository := runners.NewRepository(db.Pool)

	service := runners.NewService(registery, respository)
	handler := runners.NewHandler(service)

	protected := api.PathPrefix("/agent").Subrouter()
	protected.Use(middleware.ValidateAgentToken(db.Pool))
	protected.HandleFunc("/stream", handler.Stream).Methods(http.MethodGet)
	protected.HandleFunc("/heartbeat", handler.Heartbeat).Methods(http.MethodPost)
}
