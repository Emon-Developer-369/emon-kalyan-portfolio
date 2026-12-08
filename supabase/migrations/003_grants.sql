-- =============================================================================
-- Explicit Table & Schema Privileges for Supabase Roles (Postgres 17)
-- RLS policies still enforce row-level admin-only / least-privilege access.
-- =============================================================================

grant usage on schema public to anon, authenticated, service_role;

-- Service role (Edge Functions & migration) needs full access to public tables
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- Authenticated role (RLS policies restrict to admin / own profile)
grant select, update on public.profiles to authenticated;
grant select, update, delete on public.contact_messages to authenticated;
grant select on public.notification_logs to authenticated;
grant select, insert, update, delete on public.site_settings to authenticated;

-- Anonymous role (can only read public site_settings rows; contact submissions go via Edge Function)
grant select on public.site_settings to anon;
