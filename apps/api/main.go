package main

import (
	"log"

	"server/config"
	"server/db"
	"server/routes"

	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()
	db.Init()

	err := config.InitJWKS()
	if err != nil {
		log.Fatal("Failed to init JWKS:", err)
	}

	routes.Load()

}
