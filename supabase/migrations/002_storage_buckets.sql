-- =============================================================================
-- Supabase Storage Buckets & Policies
-- =============================================================================

-- 1. Public portfolio assets (CV PDF, project screenshots) — 10 MB max
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portfolio-assets',
  'portfolio-assets',
  true,
  10485760,
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- 2. Private admin documents — 20 MB max
insert into storage.buckets (id, name, public, file_size_limit)
values (
  'admin-documents',
  'admin-documents',
  false,
  20971520
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit;

-- Policies for portfolio-assets: public read, admin-only write/delete
drop policy if exists "portfolio_assets_public_read" on storage.objects;
create policy "portfolio_assets_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'portfolio-assets');

drop policy if exists "portfolio_assets_admin_write" on storage.objects;
create policy "portfolio_assets_admin_write"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'portfolio-assets' and public.is_admin());

drop policy if exists "portfolio_assets_admin_update" on storage.objects;
create policy "portfolio_assets_admin_update"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_admin());

drop policy if exists "portfolio_assets_admin_delete" on storage.objects;
create policy "portfolio_assets_admin_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'portfolio-assets' and public.is_admin());

-- Policies for admin-documents: admin-only read/write/delete
drop policy if exists "admin_documents_admin_all" on storage.objects;
create policy "admin_documents_admin_all"
  on storage.objects for all
  to authenticated
  using (bucket_id = 'admin-documents' and public.is_admin())
  with check (bucket_id = 'admin-documents' and public.is_admin());
