create table public.users (
  id uuid not null default gen_random_uuid (),
  email text not null,
  name text not null default 'Guest User'::text,
  login_via public.login_methods not null default 'classic'::login_methods,
  updated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now(),
  constraint users_pkey primary key (id)
) TABLESPACE pg_default;