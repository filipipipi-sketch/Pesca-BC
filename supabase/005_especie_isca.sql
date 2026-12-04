-- =====================================================================
-- PescaDicas · Espécie escrita livremente e tipo de isca (natural/artificial)
-- Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem quebrar. Rode DEPOIS do 003 e do 004.
-- =====================================================================

-- especie_id continua guardando o código das espécies conhecidas (robalo, bagre…).
-- Quando a pessoa escreve outro peixe, especie_id = 'outro' e o nome vai em especie_nome.
alter table public.capturas add column if not exists especie_nome text check (char_length(especie_nome) <= 60);
alter table public.capturas add column if not exists tipo_isca text check (tipo_isca in ('natural', 'artificial'));

-- Edição: trocar o peixe ou o tipo de isca também manda de volta para a moderação
create or replace function public.proteger_captura()
returns trigger language plpgsql security definer set search_path = public as $$
declare mudou boolean;
begin
  new.usuario_id := old.usuario_id;
  mudou := (new.ponto_id, new.especie_id, new.foto_path, new.capturado_em, coalesce(new.isca, ''), coalesce(new.montagem, ''), coalesce(new.observacao, ''), coalesce(new.especie_nome, ''), coalesce(new.tipo_isca, ''), new.privacidade, new.lat, new.lon, new.solto)
           is distinct from
           (old.ponto_id, old.especie_id, old.foto_path, old.capturado_em, coalesce(old.isca, ''), coalesce(old.montagem, ''), coalesce(old.observacao, ''), coalesce(old.especie_nome, ''), coalesce(old.tipo_isca, ''), old.privacidade, old.lat, old.lon, old.solto);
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


drop view if exists public.capturas_publicas;
create view public.capturas_publicas as
select c.id, c.ponto_id, c.especie_id, c.foto_path, c.capturado_em, c.isca, c.montagem, c.solto,
       c.status, c.criado_em, p.apelido,
       case when c.privacidade = 'publica' then c.lat end as lat,
       case when c.privacidade = 'publica' then c.lon end as lon,
       (select count(*) from public.confirmacoes f where f.captura_id = c.id and f.concorda) as confirmacoes,
       c.observacao, c.usuario_id, c.especie_nome, c.tipo_isca
  from public.capturas c
  join public.perfis p on p.id = c.usuario_id
 where c.status in ('publicada', 'confirmada')
   and c.privacidade <> 'privada';

grant select on public.capturas_publicas to anon, authenticated;

-- Nomes de peixes já usados, para sugerir enquanto a pessoa digita
create or replace view public.especies_usadas as
select lower(trim(especie_nome)) as chave, min(trim(especie_nome)) as nome, count(*)::int as vezes
  from public.capturas
 where especie_nome is not null and status in ('publicada', 'confirmada')
 group by lower(trim(especie_nome));
grant select on public.especies_usadas to anon, authenticated;
