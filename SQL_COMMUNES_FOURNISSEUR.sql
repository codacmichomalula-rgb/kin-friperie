drop policy if exists "Fournisseur met a jour les frais de livraison" on public.communes;

create policy "Fournisseur met a jour les frais de livraison" on public.communes
  for update to authenticated
  using (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'fournisseur'
    )
  )
  with check (
    exists (
      select 1 from public.users u
      where u.id = auth.uid() and u.role = 'fournisseur'
    )
  );

drop policy if exists "Fournisseur gere sa boutique" on public.fournisseurs;

create policy "Fournisseur gere sa boutique" on public.fournisseurs
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
