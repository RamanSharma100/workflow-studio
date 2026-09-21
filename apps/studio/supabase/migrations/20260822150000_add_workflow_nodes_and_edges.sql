create table if not exists "public"."workflow_nodes" (
    "id" uuid not null default gen_random_uuid(),
    "workflow_id" uuid not null references "public"."workflows"("id") on update cascade on delete cascade,
    "type" text not null,
    "name" text,
    "config" jsonb,
    "position" jsonb,
    "created_at" timestamp with time zone default now(),
    constraint "workflow_nodes_pkey" primary key ("id")
);

alter table "public"."workflow_nodes" enable row level security;

create table if not exists "public"."workflow_edges" (
    "id" uuid not null default gen_random_uuid(),
    "workflow_id" uuid not null references "public"."workflows"("id") on update cascade on delete cascade,
    "source_node_id" uuid references "public"."workflow_nodes"("id") on update cascade on delete cascade,
    "target_node_id" uuid references "public"."workflow_nodes"("id") on update cascade on delete cascade,
    "source_handle" text,
    "target_handle" text,
    "created_at" timestamp with time zone default now(),
    constraint "workflow_edges_pkey" primary key ("id")
);

alter table "public"."workflow_edges" enable row level security;
