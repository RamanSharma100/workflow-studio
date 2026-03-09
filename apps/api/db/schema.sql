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
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  os text[] not null default '{windows}'::text[],
  active boolean not null default true,
  created_at timestamp with time zone not null default now(),
  updated_at timestamp with time zone not null default now(),
  token_hash text unique,
  expires_at timestamp with time zone,
  revoked boolean default false,
  refresh_token text,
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
