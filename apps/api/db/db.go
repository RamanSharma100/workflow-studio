package db

import (
	"context"
	"log"
	"os"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var Pool *pgxpool.Pool

func Init() {
	var err error
	config, err := pgxpool.ParseConfig(os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Println("Error parsing database URL:", err)
		return
	}
	if config.ConnConfig != nil {
		config.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	}
	Pool, err = pgxpool.NewWithConfig(context.Background(), config)
	if err != nil {
		log.Println("DB not Poolected (maybe you're not using DB):", err)
		Pool = nil
		return
	}

	ensureTables()
}

func ensureTables() {
	if Pool == nil {
		return
	}
	ctx := context.Background()
	query := `
	CREATE TABLE IF NOT EXISTS public.workflow_nodes (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON UPDATE CASCADE ON DELETE CASCADE,
		type TEXT NOT NULL,
		name TEXT,
		config JSONB,
		position JSONB,
		created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
	);

	CREATE TABLE IF NOT EXISTS public.workflow_edges (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		workflow_id UUID NOT NULL REFERENCES public.workflows(id) ON UPDATE CASCADE ON DELETE CASCADE,
		source_node_id UUID REFERENCES public.workflow_nodes(id) ON UPDATE CASCADE ON DELETE CASCADE,
		target_node_id UUID REFERENCES public.workflow_nodes(id) ON UPDATE CASCADE ON DELETE CASCADE,
		source_handle TEXT,
		target_handle TEXT,
		created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
	);
	`
	if _, err := Pool.Exec(ctx, query); err != nil {
		log.Println("Error ensuring workflow tables exist:", err)
	}
}

