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
	dsn := os.Getenv("DATABASE_URL")
	if dsn == "" {
		log.Println("DATABASE_URL not set; running without PostgreSQL pool")
		return
	}

	config, err := pgxpool.ParseConfig(dsn)
	if err != nil {
		log.Println("Error parsing database URL:", err)
		return
	}
	if config.ConnConfig != nil {
		config.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeSimpleProtocol
	}
	Pool, err = pgxpool.NewWithConfig(context.Background(), config)
	if err != nil {
		log.Println("DB not connected:", err)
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
	CREATE EXTENSION IF NOT EXISTS pgcrypto;

	CREATE TABLE IF NOT EXISTS public.users (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		email TEXT UNIQUE NOT NULL,
		name TEXT NOT NULL DEFAULT '',
		password_hash TEXT NOT NULL DEFAULT '',
		login_via TEXT NOT NULL DEFAULT 'classic',
		metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
		reset_token TEXT,
		reset_token_expires_at TIMESTAMP WITH TIME ZONE,
		updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
		created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
	);

	ALTER TABLE public.users ADD COLUMN IF NOT EXISTS password_hash TEXT NOT NULL DEFAULT '';
	ALTER TABLE public.users ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;
	ALTER TABLE public.users ADD COLUMN IF NOT EXISTS reset_token TEXT;
	ALTER TABLE public.users ADD COLUMN IF NOT EXISTS reset_token_expires_at TIMESTAMP WITH TIME ZONE;

	CREATE TABLE IF NOT EXISTS public.runners (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		description TEXT NOT NULL DEFAULT '',
		type TEXT NOT NULL DEFAULT 'standard',
		status TEXT NOT NULL DEFAULT 'offline',
		active BOOLEAN NOT NULL DEFAULT true,
		enabled BOOLEAN NOT NULL DEFAULT true,
		os TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
		capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
		metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
		runner_meta JSONB,
		last_seen_at TIMESTAMP WITH TIME ZONE,
		token_hash TEXT UNIQUE,
		refresh_token TEXT,
		expires_at TIMESTAMP WITH TIME ZONE,
		revoked BOOLEAN NOT NULL DEFAULT false,
		created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
	);

	CREATE TABLE IF NOT EXISTS public.runner_logs (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		runner_id UUID NOT NULL REFERENCES public.runners(id) ON DELETE CASCADE,
		log TEXT NOT NULL,
		created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
	);

	CREATE TABLE IF NOT EXISTS public.agents (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		runner_id UUID NOT NULL REFERENCES public.runners(id) ON DELETE CASCADE,
		name TEXT NOT NULL,
		description TEXT,
		type TEXT NOT NULL DEFAULT 'agent',
		status TEXT NOT NULL DEFAULT 'idle',
		enabled BOOLEAN NOT NULL DEFAULT true,
		capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
		metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
		created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
	);

	CREATE TABLE IF NOT EXISTS public.workflows (
		id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
		name TEXT NOT NULL DEFAULT 'New Workflow',
		user_id UUID NOT NULL REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE,
		description TEXT,
		data JSONB[],
		last_run_at TIMESTAMP WITH TIME ZONE,
		last_run_status TEXT,
		metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
		run_count INTEGER NOT NULL DEFAULT 0,
		created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
		updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
	);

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
