-- Pure PostgreSQL Schema (no Supabase dependencies)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS public.users (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT ''::text,
  password_hash text NOT NULL DEFAULT ''::text,
  login_via text NOT NULL DEFAULT 'classic'::text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  reset_token text,
  reset_token_expires_at timestamp with time zone,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT users_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.runners (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text NOT NULL DEFAULT ''::text,
  type text NOT NULL DEFAULT 'standard'::text,
  status text NOT NULL DEFAULT 'offline'::text,
  active boolean NOT NULL DEFAULT true,
  enabled boolean NOT NULL DEFAULT true,
  os text[] NOT NULL DEFAULT ARRAY[]::text[],
  capabilities jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  runner_meta jsonb,
  last_seen_at timestamp with time zone,
  token_hash text UNIQUE,
  refresh_token text,
  expires_at timestamp with time zone,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT runners_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.runner_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  runner_id uuid NOT NULL REFERENCES public.runners(id) ON DELETE CASCADE,
  log text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT runner_logs_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.agents (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  runner_id uuid NOT NULL REFERENCES public.runners(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  type text NOT NULL DEFAULT 'agent'::text,
  status text NOT NULL DEFAULT 'idle'::text,
  enabled boolean NOT NULL DEFAULT true,
  capabilities jsonb NOT NULL DEFAULT '[]'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT agents_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.workflows (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'New Workflow'::text,
  user_id uuid NOT NULL REFERENCES public.users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  description text,
  data jsonb[],
  last_run_at timestamp with time zone,
  last_run_status text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  run_count integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT workflows_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.workflow_nodes (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflows(id) ON UPDATE CASCADE ON DELETE CASCADE,
  type text NOT NULL,
  name text,
  config jsonb,
  position jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT workflow_nodes_pkey PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS public.workflow_edges (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  workflow_id uuid NOT NULL REFERENCES public.workflows(id) ON UPDATE CASCADE ON DELETE CASCADE,
  source_node_id uuid REFERENCES public.workflow_nodes(id) ON UPDATE CASCADE ON DELETE CASCADE,
  target_node_id uuid REFERENCES public.workflow_nodes(id) ON UPDATE CASCADE ON DELETE CASCADE,
  source_handle text,
  target_handle text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT workflow_edges_pkey PRIMARY KEY (id)
);
