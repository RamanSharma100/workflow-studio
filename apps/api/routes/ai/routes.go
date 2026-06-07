package routes_ai

import (
	"net/http"
	"server/internal/ai"

	"github.com/gorilla/mux"
)

func RegisterRoutes(api *mux.Router) {
	service := ai.NewService()
	handler := ai.NewHandler(service)

	router := api.PathPrefix("/chat").Subrouter()

	router.HandleFunc("/gemini", handler.Chat).Methods(http.MethodPost)
}
