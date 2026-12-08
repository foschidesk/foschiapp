-- ============================================================
-- 0012 · Storage: private bucket for company assets
-- ============================================================

insert into storage.buckets (id, name, public)
values ('company-assets', 'company-assets', false)
on conflict (id) do nothing;

-- Company members can read assets of their company (path prefix = company id).
create policy "company-assets-read" on storage.objects
  for select using (
    bucket_id = 'company-assets'
    and public.is_member_of(
      (storage.foldername(name))[1]::uuid
    )
  );

create policy "company-assets-write" on storage.objects
  for insert with check (
    bucket_id = 'company-assets'
    and public.has_permission(
      (storage.foldername(name))[1]::uuid, 'settings', 'manage'
    )
  );

create policy "company-assets-delete" on storage.objects
  for delete using (
    bucket_id = 'company-assets'
    and public.has_permission(
      (storage.foldername(name))[1]::uuid, 'settings', 'manage'
    )
  );
