drop extension if exists "pg_net";

revoke delete on table "public"."workflow_edges" from "anon";

revoke insert on table "public"."workflow_edges" from "anon";

revoke references on table "public"."workflow_edges" from "anon";

revoke select on table "public"."workflow_edges" from "anon";

revoke trigger on table "public"."workflow_edges" from "anon";

revoke truncate on table "public"."workflow_edges" from "anon";

revoke update on table "public"."workflow_edges" from "anon";

revoke delete on table "public"."workflow_edges" from "authenticated";

revoke insert on table "public"."workflow_edges" from "authenticated";

revoke references on table "public"."workflow_edges" from "authenticated";

revoke select on table "public"."workflow_edges" from "authenticated";

revoke trigger on table "public"."workflow_edges" from "authenticated";

revoke truncate on table "public"."workflow_edges" from "authenticated";

revoke update on table "public"."workflow_edges" from "authenticated";

revoke delete on table "public"."workflow_edges" from "service_role";

revoke insert on table "public"."workflow_edges" from "service_role";

revoke references on table "public"."workflow_edges" from "service_role";

revoke select on table "public"."workflow_edges" from "service_role";

revoke trigger on table "public"."workflow_edges" from "service_role";

revoke truncate on table "public"."workflow_edges" from "service_role";

revoke update on table "public"."workflow_edges" from "service_role";

revoke delete on table "public"."workflow_nodes" from "anon";

revoke insert on table "public"."workflow_nodes" from "anon";

revoke references on table "public"."workflow_nodes" from "anon";

revoke select on table "public"."workflow_nodes" from "anon";

revoke trigger on table "public"."workflow_nodes" from "anon";

revoke truncate on table "public"."workflow_nodes" from "anon";

revoke update on table "public"."workflow_nodes" from "anon";

revoke delete on table "public"."workflow_nodes" from "authenticated";

revoke insert on table "public"."workflow_nodes" from "authenticated";

revoke references on table "public"."workflow_nodes" from "authenticated";

revoke select on table "public"."workflow_nodes" from "authenticated";

revoke trigger on table "public"."workflow_nodes" from "authenticated";

revoke truncate on table "public"."workflow_nodes" from "authenticated";

revoke update on table "public"."workflow_nodes" from "authenticated";

revoke delete on table "public"."workflow_nodes" from "service_role";

revoke insert on table "public"."workflow_nodes" from "service_role";

revoke references on table "public"."workflow_nodes" from "service_role";

revoke select on table "public"."workflow_nodes" from "service_role";

revoke trigger on table "public"."workflow_nodes" from "service_role";

revoke truncate on table "public"."workflow_nodes" from "service_role";

revoke update on table "public"."workflow_nodes" from "service_role";

alter table "public"."workflow_edges" drop constraint "workflow_edges_source_node_id_fkey";

alter table "public"."workflow_edges" drop constraint "workflow_edges_target_node_id_fkey";

alter table "public"."workflow_edges" drop constraint "workflow_edges_workflow_id_fkey";

alter table "public"."workflow_nodes" drop constraint "workflow_nodes_workflow_id_fkey";

alter table "public"."workflow_edges" drop constraint "workflow_edges_pkey";

alter table "public"."workflow_nodes" drop constraint "workflow_nodes_pkey";

drop index if exists "public"."workflow_edges_pkey";

drop index if exists "public"."workflow_nodes_pkey";

drop table "public"."workflow_edges";

drop table "public"."workflow_nodes";

alter table "public"."workflows" add column "data" jsonb[];

alter table "public"."workflows" add column "last_run_at" timestamp with time zone;

alter table "public"."workflows" add column "last_run_status" text;

CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.sync_new_user();


