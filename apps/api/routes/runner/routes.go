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

	protected := api.PathPrefix("/runner").Subrouter()
	protected.Use(middleware.ValidateRunnerToken(db.Pool))
	protected.HandleFunc("/stream", handler.Stream).Methods(http.MethodGet)
	protected.HandleFunc("/heartbeat", handler.Heartbeat).Methods(http.MethodPost)

	trigger := api.PathPrefix("/runner").Subrouter()
	trigger.Use(middleware.ValidateUserToken(db.Pool))
	trigger.Use(middleware.AttachRunnerContext(db.Pool))
	trigger.HandleFunc("/trigger", handler.Trigger).Methods(http.MethodPost)
	trigger.HandleFunc(
		"/confirm",
		handler.Confirm,
	).Methods(http.MethodPost)

	router := api.PathPrefix("/runner").Subrouter()
	router.HandleFunc(
		"/init",
		handler.Init,
	).Methods(http.MethodGet)
}
