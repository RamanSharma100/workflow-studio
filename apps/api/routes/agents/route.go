package routes_agents

import (
	"server/db"
	"server/internal/agents"
	"server/middleware"

	"github.com/gorilla/mux"
)

func RegisterRoutes(api *mux.Router) {

	router := api.PathPrefix("/agents").Subrouter()

	router.Use(middleware.ValidateUserToken(db.Pool))
	router.Use(middleware.AttachRunnerContext(db.Pool))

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
