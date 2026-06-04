
create policy "Public can read legend media"
  on storage.objects for select
  using (bucket_id = 'legend-media');

create policy "Admins can upload legend media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'legend-media' and public.has_role(auth.uid(), 'admin'));

create policy "Admins can update legend media"
  on storage.objects for update to authenticated
  using (bucket_id = 'legend-media' and public.has_role(auth.uid(), 'admin'));

create policy "Admins can delete legend media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'legend-media' and public.has_role(auth.uid(), 'admin'));
