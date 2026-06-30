package routes_agents

import (
	"server/db"
	"server/internal/agents"

	"github.com/gorilla/mux"
)

func RegisterRoutes(api *mux.Router) {

	router := api.PathPrefix("/agents").Subrouter()

	agentRepo := agents.NewRepository(db.Pool)

	agentService := agents.NewService(
		agentRepo,
	)

	agentHandler := agents.NewHandler(
		agentService,
	)

	router.HandleFunc(
		"",
		agentHandler.List,
	).Methods("GET")

	router.HandleFunc(
		"/{id}",
		agentHandler.Get,
	).Methods("GET")

	router.HandleFunc(
		"",
		agentHandler.Create,
	).Methods("POST")

	router.HandleFunc(
		"/{id}",
		agentHandler.Update,
	).Methods("PUT")

	router.HandleFunc(
		"/{id}",
		agentHandler.Delete,
	).Methods("DELETE")
}
