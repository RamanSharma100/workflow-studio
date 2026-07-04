create type public.login_methods as enum ('classic', 'google');

create table public.users (
  id uuid not null default gen_random_uuid (),
  email text not null,
  name text not null default 'Guest User'::text,
  login_via public.login_methods not null default 'classic'::login_methods,
  updated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  constraint users_pkey primary key (id)
) TABLESPACE pg_default;

create table public.agents (
  id uuid not null default gen_random_uuid (),
  runner_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  description text not null default ''::text,
  type text not null default 'standard'::text,
  status text not null default 'offline'::text,
  enabled boolean not null default true,
  capabilities jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  constraint agents_pkey primary key (id)
) TABLESPACE pg_default;

create table public.workflows (
    id uuid not null default gen_random_uuid(),
    name text not null default 'New Workflow'::text,
    user_id uuid not null references public.users(id) on update cascade on delete cascade,
    description text,
    created_at timestamp with time zone not null default now(),
    updated_at timestamp with time zone not null default now(),
    data jsonb[],
    constraint workflows_pkey primary key (id)
);
