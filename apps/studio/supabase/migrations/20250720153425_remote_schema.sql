create table "public"."workflow_edges" (
    "id" uuid not null default uuid_generate_v4(),
    "workflow_id" uuid,
    "source_node_id" uuid,
    "target_node_id" uuid,
    "source_handle" text,
    "target_handle" text,
    "created_at" timestamp without time zone default now()
);


alter table "public"."workflow_edges" enable row level security;

create table "public"."workflow_nodes" (
    "id" uuid not null default uuid_generate_v4(),
    "workflow_id" uuid,
    "type" text not null,
    "name" text,
    "config" jsonb,
    "position" jsonb,
    "created_at" timestamp without time zone default now()
);


alter table "public"."workflow_nodes" enable row level security;

create table "public"."workflows" (
    "id" uuid not null default gen_random_uuid(),
    "name" text not null default 'New Workflow'::text,
    "user_id" uuid not null,
    "description" text,
    "created_at" timestamp with time zone not null default now(),
    "updated_at" timestamp with time zone not null default now()
);


alter table "public"."workflows" enable row level security;

alter table "public"."agents" add column "expires_at" timestamp with time zone;

alter table "public"."agents" add column "refresh_token" text;

alter table "public"."agents" add column "revoked" boolean default false;

alter table "public"."agents" add column "token_hash" text;

CREATE UNIQUE INDEX agents_token_hash_key ON public.agents USING btree (token_hash);

CREATE UNIQUE INDEX workflow_edges_pkey ON public.workflow_edges USING btree (id);

CREATE UNIQUE INDEX workflow_nodes_pkey ON public.workflow_nodes USING btree (id);

CREATE UNIQUE INDEX workflows_pkey ON public.workflows USING btree (id);

alter table "public"."workflow_edges" add constraint "workflow_edges_pkey" PRIMARY KEY using index "workflow_edges_pkey";

alter table "public"."workflow_nodes" add constraint "workflow_nodes_pkey" PRIMARY KEY using index "workflow_nodes_pkey";

alter table "public"."workflows" add constraint "workflows_pkey" PRIMARY KEY using index "workflows_pkey";

alter table "public"."agents" add constraint "agents_token_hash_key" UNIQUE using index "agents_token_hash_key";

alter table "public"."workflow_edges" add constraint "workflow_edges_source_node_id_fkey" FOREIGN KEY (source_node_id) REFERENCES workflow_nodes(id) ON DELETE CASCADE not valid;

alter table "public"."workflow_edges" validate constraint "workflow_edges_source_node_id_fkey";

alter table "public"."workflow_edges" add constraint "workflow_edges_target_node_id_fkey" FOREIGN KEY (target_node_id) REFERENCES workflow_nodes(id) ON DELETE CASCADE not valid;

alter table "public"."workflow_edges" validate constraint "workflow_edges_target_node_id_fkey";

alter table "public"."workflow_edges" add constraint "workflow_edges_workflow_id_fkey" FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE not valid;

alter table "public"."workflow_edges" validate constraint "workflow_edges_workflow_id_fkey";

alter table "public"."workflow_nodes" add constraint "workflow_nodes_workflow_id_fkey" FOREIGN KEY (workflow_id) REFERENCES workflows(id) ON DELETE CASCADE not valid;

alter table "public"."workflow_nodes" validate constraint "workflow_nodes_workflow_id_fkey";

alter table "public"."workflows" add constraint "workflows_user_id_fkey" FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE not valid;

alter table "public"."workflows" validate constraint "workflows_user_id_fkey";

set check_function_bodies = off;

CREATE OR REPLACE FUNCTION public.sync_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
begin
  insert into public.users (id, email, name, login_via)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', 'Guest User'),
    'classic'
  );
  return new;
end;
$function$
;

grant delete on table "public"."workflow_edges" to "anon";

grant insert on table "public"."workflow_edges" to "anon";

grant references on table "public"."workflow_edges" to "anon";

grant select on table "public"."workflow_edges" to "anon";

grant trigger on table "public"."workflow_edges" to "anon";

grant truncate on table "public"."workflow_edges" to "anon";

grant update on table "public"."workflow_edges" to "anon";

grant delete on table "public"."workflow_edges" to "authenticated";

grant insert on table "public"."workflow_edges" to "authenticated";

grant references on table "public"."workflow_edges" to "authenticated";

grant select on table "public"."workflow_edges" to "authenticated";

grant trigger on table "public"."workflow_edges" to "authenticated";

grant truncate on table "public"."workflow_edges" to "authenticated";

grant update on table "public"."workflow_edges" to "authenticated";

grant delete on table "public"."workflow_edges" to "service_role";

grant insert on table "public"."workflow_edges" to "service_role";

grant references on table "public"."workflow_edges" to "service_role";

grant select on table "public"."workflow_edges" to "service_role";

grant trigger on table "public"."workflow_edges" to "service_role";

grant truncate on table "public"."workflow_edges" to "service_role";

grant update on table "public"."workflow_edges" to "service_role";

grant delete on table "public"."workflow_nodes" to "anon";

grant insert on table "public"."workflow_nodes" to "anon";

grant references on table "public"."workflow_nodes" to "anon";

grant select on table "public"."workflow_nodes" to "anon";

grant trigger on table "public"."workflow_nodes" to "anon";

grant truncate on table "public"."workflow_nodes" to "anon";

grant update on table "public"."workflow_nodes" to "anon";

grant delete on table "public"."workflow_nodes" to "authenticated";

grant insert on table "public"."workflow_nodes" to "authenticated";

grant references on table "public"."workflow_nodes" to "authenticated";

grant select on table "public"."workflow_nodes" to "authenticated";

grant trigger on table "public"."workflow_nodes" to "authenticated";

grant truncate on table "public"."workflow_nodes" to "authenticated";

grant update on table "public"."workflow_nodes" to "authenticated";

grant delete on table "public"."workflow_nodes" to "service_role";

grant insert on table "public"."workflow_nodes" to "service_role";

grant references on table "public"."workflow_nodes" to "service_role";

grant select on table "public"."workflow_nodes" to "service_role";

grant trigger on table "public"."workflow_nodes" to "service_role";

grant truncate on table "public"."workflow_nodes" to "service_role";

grant update on table "public"."workflow_nodes" to "service_role";

grant delete on table "public"."workflows" to "anon";

grant insert on table "public"."workflows" to "anon";

grant references on table "public"."workflows" to "anon";

grant select on table "public"."workflows" to "anon";

grant trigger on table "public"."workflows" to "anon";

grant truncate on table "public"."workflows" to "anon";

grant update on table "public"."workflows" to "anon";

grant delete on table "public"."workflows" to "authenticated";

grant insert on table "public"."workflows" to "authenticated";

grant references on table "public"."workflows" to "authenticated";

grant select on table "public"."workflows" to "authenticated";

grant trigger on table "public"."workflows" to "authenticated";

grant truncate on table "public"."workflows" to "authenticated";

grant update on table "public"."workflows" to "authenticated";

grant delete on table "public"."workflows" to "service_role";

grant insert on table "public"."workflows" to "service_role";

grant references on table "public"."workflows" to "service_role";

grant select on table "public"."workflows" to "service_role";

grant trigger on table "public"."workflows" to "service_role";

grant truncate on table "public"."workflows" to "service_role";

grant update on table "public"."workflows" to "service_role";

create policy "Allow insert on own row"
on "public"."users"
as permissive
for insert
to authenticated, anon
with check ((auth.uid() = id));



