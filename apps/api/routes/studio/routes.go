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

	router.HandleFunc(
		"/stream",
		module.Handler.StreamHandler,
	).Methods(http.MethodGet)
}
