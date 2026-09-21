package routes_workflow

import (
	"net/http"
	"server/db"
	"server/internal/workflows"
	"server/middleware"

	"github.com/gorilla/mux"
)

func RegisterRoutes(router *mux.Router) {

	router = router.PathPrefix("/workflow").Subrouter()

	router.Use(middleware.ValidateUserToken(db.Pool))
	router.Use(middleware.AttachRunnerContext(db.Pool))

	router.HandleFunc(
		"",
		workflows.CreateWorkflowHandler,
	).Methods(http.MethodPost)

	router.HandleFunc(
		"",
		workflows.ListWorkflowsHandler,
	).Methods(http.MethodGet)

	router.HandleFunc(
		"/analytics/nodes",
		workflows.GetNodeAnalyticsHandler,
	).Methods(http.MethodGet)

	router.HandleFunc(
		"/{id}",
		workflows.GetWorkflowHandler,
	).Methods(http.MethodGet)


	router.HandleFunc(
		"/{id}",
		workflows.UpdateWorkflowHandler,
	).Methods(http.MethodPut, http.MethodPatch)

	router.HandleFunc(
		"/{id}",
		workflows.DeleteWorkflowHandler,
	).Methods(http.MethodDelete)

	router.HandleFunc(
		"/debug/all",
		workflows.DebugListAllWorkflowsHandler,
	).Methods(http.MethodGet)
}
