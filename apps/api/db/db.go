package db

import (
	"context"
	"log"
	"os"

	"github.com/jackc/pgx/v5"
)

var Conn *pgx.Conn

func Init() {
	var err error
	config, err := pgx.ParseConfig(os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Println("Error parsing database URL:", err)
		return
	}
	config.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	Conn, err = pgx.ConnectConfig(context.Background(), config)
	if err != nil {
		log.Println("DB not connected (maybe you're not using DB):", err)
		Conn = nil
	}
}
