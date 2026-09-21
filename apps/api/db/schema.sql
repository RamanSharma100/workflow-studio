-- Enums
create type public.login_methods as enum ('classic', 'google', 'github', 'linkedin', 'discord', 'microsoft');
create type public.agent_type_enum as enum ('agent', 'tool');

-- Users table
create table public.users (
  id uuid not null default gen_random_uuid (),
  email text not null,
  name text not null default 'Guest User'::text,
  login_via public.login_methods not null default 'classic'::public.login_methods,
  updated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  constraint users_pkey primary key (id)
);

-- Runners table
create table public.runners (
  id uuid not null default gen_random_uuid (),
  runner_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  description text not null default ''::text,
  type text not null default 'standard'::text,
  status text not null default 'offline'::text,
  enabled boolean not null default true,
  capabilities jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  runner_meta jsonb,
  last_seen timestamp with time zone,
  token_hash text unique,
  refresh_token text,
  expires_at timestamp with time zone,
  revoked boolean default false,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint runners_pkey primary key (id)
);

-- Runner Logs table
create table public.runner_logs (
  id uuid not null default gen_random_uuid (),
  runner_id uuid not null references public.runners(id) on delete cascade,
  log text not null,
  created_at timestamp with time zone not null default now(),
  constraint runner_logs_pkey primary key (id)
);

-- Agents table
create table public.agents (
  id uuid not null default gen_random_uuid (),
  runner_id uuid not null references public.runners(id) on delete cascade,
  name text not null,
  description text,
  type public.agent_type_enum not null,
  status text not null default 'idle'::text,
  enabled boolean not null default true,
  capabilities jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint agents_pkey primary key (id)
);

-- Workflows table
create table public.workflows (
  id uuid not null default gen_random_uuid (),
  name text not null default 'New Workflow'::text,
  user_id uuid not null references public.users(id) on update cascade on delete cascade,
  description text,
  data jsonb[],
  last_run_at timestamp with time zone,
  last_run_status text,
  metadata jsonb not null default '{}'::jsonb,
  run_count integer not null default 0,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint workflows_pkey primary key (id)
);

-- Workflow Nodes table
create table public.workflow_nodes (
  id uuid not null default gen_random_uuid (),
  workflow_id uuid not null references public.workflows(id) on update cascade on delete cascade,
  type text not null,
  name text,
  config jsonb,
  position jsonb,
  created_at timestamp with time zone not null default now(),
  constraint workflow_nodes_pkey primary key (id)
);

-- Workflow Edges table
create table public.workflow_edges (
  id uuid not null default gen_random_uuid (),
  workflow_id uuid not null references public.workflows(id) on update cascade on delete cascade,
  source_node_id uuid references public.workflow_nodes(id) on update cascade on delete cascade,
  target_node_id uuid references public.workflow_nodes(id) on update cascade on delete cascade,
  source_handle text,
  target_handle text,
  created_at timestamp with time zone not null default now(),
  constraint workflow_edges_pkey primary key (id)
);
