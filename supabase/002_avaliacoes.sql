-- =====================================================================
-- PescaDicas · Avaliação dos pontos (estrelas)
-- Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem quebrar.
-- =====================================================================

-- Uma avaliação por pescador por ponto (ele pode mudar depois)
create table if not exists public.avaliacoes (
  usuario_id      uuid not null references public.perfis (id) on delete cascade,
  ponto_id        text not null check (char_length(ponto_id) <= 80),
  estacionamento  smallint not null check (estacionamento between 1 and 5),
  acesso          smallint not null check (acesso between 1 and 5),
  seguranca       smallint not null check (seguranca between 1 and 5),
  estrutura       smallint not null check (estrutura between 1 and 5),
  cadeira_rodas   boolean,            -- null = não sei
  atualizado_em   timestamptz not null default now(),
  primary key (usuario_id, ponto_id)
);

create or replace function public.carimbar_avaliacao()
returns trigger language plpgsql as $$
begin
  new.atualizado_em := now();
  return new;
end $$;

drop trigger if exists carimbar_avaliacao on public.avaliacoes;
create trigger carimbar_avaliacao before insert or update on public.avaliacoes
  for each row execute function public.carimbar_avaliacao();

alter table public.avaliacoes enable row level security;

drop policy if exists av_ler on public.avaliacoes;
create policy av_ler on public.avaliacoes for select using (true);
drop policy if exists av_inserir on public.avaliacoes;
create policy av_inserir on public.avaliacoes for insert with check (usuario_id = auth.uid());
drop policy if exists av_editar on public.avaliacoes;
create policy av_editar on public.avaliacoes for update using (usuario_id = auth.uid()) with check (usuario_id = auth.uid());
drop policy if exists av_apagar on public.avaliacoes;
create policy av_apagar on public.avaliacoes for delete using (usuario_id = auth.uid() or public.e_moderador());

-- Médias por ponto, para o site mostrar
create or replace view public.avaliacoes_media as
select ponto_id,
       count(*)::int                                   as avaliacoes,
       round(avg(estacionamento), 1)::float            as estacionamento,
       round(avg(acesso), 1)::float                    as acesso,
       round(avg(seguranca), 1)::float                 as seguranca,
       round(avg(estrutura), 1)::float                 as estrutura,
       round((avg(estacionamento) + avg(acesso) + avg(seguranca) + avg(estrutura)) / 4, 1)::float as geral,
       count(*) filter (where cadeira_rodas)::int      as cadeira_sim,
       count(*) filter (where cadeira_rodas = false)::int as cadeira_nao
  from public.avaliacoes
 group by ponto_id;

-- Permissões (projetos novos do Supabase não liberam sozinhos)
grant select on public.avaliacoes, public.avaliacoes_media to anon;
grant select, insert, update, delete on public.avaliacoes to authenticated;
grant select on public.avaliacoes_media to authenticated;
