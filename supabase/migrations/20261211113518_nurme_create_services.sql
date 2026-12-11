-- Match Nurme's existing catalog editing permission; no new public access.
create policy "Nurme creates own services" on public.services
for insert to authenticated
with check (public.current_professional_key() = 'nurme' and professional_key = 'nurme');
