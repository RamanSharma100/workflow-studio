package routes_mcp

import (
	"net/http"
	"server/internal/mcp"

	"github.com/gorilla/mux"
)

func RegisterRoutes(api *mux.Router) {
	mcpService := mcp.NewService()
	mcpHandler := mcp.NewHandler(mcpService)

	router := api.PathPrefix("/mcp").Subrouter()

	router.HandleFunc(
		"",
		mcpHandler.Handle,
	).Methods(http.MethodPost, http.MethodGet)

	router.HandleFunc(
		"/sse",
		mcpHandler.SSE,
	).Methods(http.MethodGet)
}
