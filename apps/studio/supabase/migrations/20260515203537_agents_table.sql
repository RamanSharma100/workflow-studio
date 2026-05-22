create type "public"."agent_type_enum" as enum ('agent', 'tool');

create table if not exists "public"."agents" (
    "id" uuid not null primary key default gen_random_uuid(),
    "runner_id" uuid not null references "public"."runners" ("id") on delete cascade,
    "name" text not null,
    "description" text,
    "type" "public"."agent_type_enum" not null,
    "status" text not null default 'idle',
    "enabled" boolean not null default true,
    "capabilities" jsonb not null default '[]'::jsonb,
    "metadata" jsonb not null default '{}'::jsonb,
    "created_at" timestamptz not null default now(),
    "updated_at" timestamptz not null default now()
);

create index "agents_runner_id_idx" on "public"."agents" ("runner_id");
create index "agents_status_idx" on "public"."agents" ("status");

create table if not exists "public"."agent_logs" (
    "id" uuid not null primary key default gen_random_uuid(),
    "agent_id" uuid not null references "public"."agents" ("id") on delete cascade,
    "log" text not null,
    "created_at" timestamptz not null default now()
);

create index "agent_logs_agent_id_idx" on "public"."agent_logs" ("agent_id");
