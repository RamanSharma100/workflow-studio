alter table "public"."agents" rename to "runners";
alter table "public"."agent_logs" rename to "runner_logs";

alter table "public"."runners" disable row level security;
alter table "public"."runner_logs" disable row level security;

delete from "public"."runners" ;
delete from "public"."runner_logs" ;

alter table "public"."runners" add column "runner_meta" jsonb;

alter table "public"."runner_logs" rename column "agent_id" to "runner_id";
alter table "public"."runner_logs" add constraint "runner_logs_runner_id_fkey" foreign key ("runner_id") references "public"."runners" ("id") on delete cascade;

create index "runner_logs_runner_id_idx" on "public"."runner_logs" ("runner_id");