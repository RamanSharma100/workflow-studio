-- Add telemetry columns to workflows table
alter table "public"."workflows" add column if not exists "metadata" jsonb not null default '{}'::jsonb;
alter table "public"."workflows" add column if not exists "run_count" integer not null default 0;
