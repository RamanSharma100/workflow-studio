package routes_studio

import (
	"net/http"

	"server/db"
	"server/internal/studio"
	"server/middleware"

	"github.com/gorilla/mux"
)

func RegisterRoutes(
	api *mux.Router,
) {
	router := api.PathPrefix("/studio").Subrouter()

	module := studio.NewModule()

	router.Handle(
		"/workflow/status",
		middleware.ValidateRunnerToken(db.Pool)(
			http.HandlerFunc(
				module.Handler.WorkflowStatusHandler,
			),
		),
	).Methods(http.MethodPost)

	router.Handle(
		"/workflow/status",
		middleware.ValidateUserToken(db.Pool)(
			http.HandlerFunc(
				module.Handler.WorkflowStatusPollHandler,
			),
		),
	).Methods(http.MethodGet)

	router.HandleFunc(
		"/stream",
		module.Handler.StreamHandler,
	).Methods(http.MethodGet)
}
