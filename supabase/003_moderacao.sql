-- =====================================================================
-- PescaDicas · Edição de capturas e moderação
-- Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem quebrar.
-- =====================================================================

alter table public.capturas add column if not exists motivo_recusa text check (char_length(motivo_recusa) <= 300);
alter table public.capturas add column if not exists editado_em timestamptz;

-- Regras de edição:
-- * Moderador/dono pode mudar tudo, inclusive aprovar e recusar.
-- * O autor pode corrigir a captura, mas se ela já estava publicada (ou recusada),
--   volta para "pendente" e passa de novo pela moderação. As confirmações caem.
create or replace function public.proteger_captura()
returns trigger language plpgsql security definer set search_path = public as $$
declare mudou boolean;
begin
  new.usuario_id := old.usuario_id;
  mudou := (new.ponto_id, new.especie_id, new.foto_path, new.capturado_em, coalesce(new.isca, ''), coalesce(new.montagem, ''), coalesce(new.observacao, ''), new.privacidade, new.lat, new.lon, new.solto)
           is distinct from
           (old.ponto_id, old.especie_id, old.foto_path, old.capturado_em, coalesce(old.isca, ''), coalesce(old.montagem, ''), coalesce(old.observacao, ''), old.privacidade, old.lat, old.lon, old.solto);
  if mudou then new.editado_em := now(); end if;

  -- mudanças feitas pelo próprio banco (ex.: selo "confirmada") ou por moderador
  if auth.uid() is null or pg_trigger_depth() > 1 or public.e_moderador() then
    if new.status <> 'recusada' then new.motivo_recusa := null; end if;
    return new;
  end if;

  -- autor comum
  new.motivo_recusa := old.motivo_recusa;
  new.status := old.status;
  if mudou and old.status in ('publicada', 'confirmada', 'recusada') then
    new.status := 'pendente';
    new.motivo_recusa := null;
    delete from public.confirmacoes where captura_id = old.id;
  end if;
  return new;
end $$;

-- Duas confirmações de outros pescadores = "confirmada" (o banco faz a mudança)
create or replace function public.contar_confirmacoes()
returns trigger language plpgsql security definer set search_path = public as $$
declare dono uuid; sim int;
begin
  select usuario_id into dono from public.capturas where id = new.captura_id;
  if dono = new.usuario_id then
    raise exception 'Você não pode confirmar a própria captura.';
  end if;
  select count(*) into sim from public.confirmacoes
   where captura_id = new.captura_id and concorda and usuario_id <> dono;
  if sim >= 2 then
    update public.capturas set status = 'confirmada'
     where id = new.captura_id and status = 'publicada';
  end if;
  return new;
end $$;

-- Visão pública: inclui a descrição e quem postou (para o autor ver o botão Editar)
drop view if exists public.capturas_publicas;
create view public.capturas_publicas as
select c.id, c.ponto_id, c.especie_id, c.foto_path, c.capturado_em, c.isca, c.montagem, c.solto,
       c.status, c.criado_em, p.apelido,
       case when c.privacidade = 'publica' then c.lat end as lat,
       case when c.privacidade = 'publica' then c.lon end as lon,
       (select count(*) from public.confirmacoes f where f.captura_id = c.id and f.concorda) as confirmacoes,
       c.observacao, c.usuario_id
  from public.capturas c
  join public.perfis p on p.id = c.usuario_id
 where c.status in ('publicada', 'confirmada')
   and c.privacidade <> 'privada';

grant select on public.capturas_publicas to anon, authenticated;

-- Fotos: o autor pode trocar a foto (apaga a antiga e envia outra) e o moderador pode apagar
drop policy if exists fotos_apagar on storage.objects;
create policy fotos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.e_moderador()));
