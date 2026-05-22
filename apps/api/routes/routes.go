package runner

import (
	"net/http"

	routes_runner "server/routes/runner"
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

	routes_runner.RegisterRoutes(api)
	routes_workflow.RegisterRoutes(api)
}
