package routes_runner

import (
	"net/http"
	"server/db"
	"server/internal/agents"
	"server/internal/runners"

	"server/middleware"

	"github.com/gorilla/mux"
)

func RegisterRoutes(api *mux.Router) {
	registery := runners.NewRegistry()
	respository := runners.NewRepository(db.Pool)
	agentRepository := agents.NewRepository(db.Pool)

	service := runners.NewService(registery, respository)
	agentService := agents.NewService(agentRepository)
	handler := runners.NewHandler(service, agentService)

	protected := api.PathPrefix("/runner").Subrouter()
	protected.Use(middleware.ValidateRunnerToken(db.Pool))
	protected.HandleFunc("/stream", handler.Stream).Methods(http.MethodGet)
	protected.HandleFunc("/heartbeat", handler.Heartbeat).Methods(http.MethodPost)

	trigger := api.PathPrefix("/runner").Subrouter()
	trigger.Use(middleware.ValidateUserToken(db.Pool))
	trigger.Use(middleware.AttachRunnerContext(db.Pool))
	trigger.HandleFunc("/list", handler.ListRunners).Methods(http.MethodGet)
	trigger.HandleFunc("/trigger", handler.Trigger).Methods(http.MethodPost)
	trigger.HandleFunc("/record/start", handler.RecordStart).Methods(http.MethodPost)
	trigger.HandleFunc("/record/stop", handler.RecordStop).Methods(http.MethodPost)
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
