-- =====================================================================
-- PescaDicas · Painel do dono: banners, usuários e pontos da comunidade
-- Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem quebrar. Rode DEPOIS do 003_moderacao.sql.
-- =====================================================================

-- Só o dono do site
create or replace function public.e_dono()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel = 'dono');
$$;

-- ---------- Banners (anúncios vendidos) ----------
create table if not exists public.banners (
  id          uuid primary key default gen_random_uuid(),
  cliente     text not null check (char_length(cliente) between 2 and 100),
  contato     text check (char_length(contato) <= 100),
  telefone    text check (char_length(telefone) <= 30),
  email       text check (char_length(email) <= 120),
  link        text check (link ~* '^https?://'),
  espaco      text not null check (espaco in ('topo', 'lateral', 'artigo', 'ponto', 'mapa')),
  arte_path   text not null,
  texto_alt   text check (char_length(texto_alt) <= 150),
  inicio      date not null,
  fim         date not null,
  valor       numeric(10, 2),
  observacao  text check (char_length(observacao) <= 500),
  ativo       boolean not null default true,
  cliques     int not null default 0,
  criado_em   timestamptz not null default now(),
  check (fim >= inicio)
);
alter table public.banners enable row level security;
drop policy if exists ban_dono on public.banners;
create policy ban_dono on public.banners for all using (public.e_dono()) with check (public.e_dono());

-- O que o site mostra: só banners ativos dentro do período, sem dados do contrato
create or replace view public.banners_no_ar as
select id, espaco, arte_path, link, coalesce(texto_alt, cliente) as texto_alt
  from public.banners
 where ativo and current_date between inicio and fim;

-- Conta cliques sem expor a tabela
create or replace function public.clique_banner(b uuid)
returns void language sql security definer set search_path = public as $$
  update public.banners set cliques = cliques + 1 where id = b and ativo;
$$;

grant select on public.banners_no_ar to anon, authenticated;
grant select, insert, update, delete on public.banners to authenticated;
grant execute on function public.clique_banner(uuid) to anon, authenticated;

-- Artes dos banners: bucket público, só o dono envia e apaga
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('banners', 'banners', true, 2097152, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
drop policy if exists banners_enviar on storage.objects;
create policy banners_enviar on storage.objects for insert to authenticated with check (bucket_id = 'banners' and public.e_dono());
drop policy if exists banners_apagar on storage.objects;
create policy banners_apagar on storage.objects for delete to authenticated using (bucket_id = 'banners' and public.e_dono());

-- ---------- Usuários (só o dono vê a lista com e-mail) ----------
create or replace function public.lista_usuarios()
returns table (id uuid, apelido text, email text, papel text, cidade text, criado_em timestamptz, ultimo_acesso timestamptz, capturas bigint, ja_peguei bigint)
language sql stable security definer set search_path = public, auth as $$
  select p.id, p.apelido, u.email::text, p.papel, p.cidade, p.criado_em, u.last_sign_in_at,
         (select count(*) from public.capturas c where c.usuario_id = p.id),
         (select count(*) from public.ja_peguei j where j.usuario_id = p.id)
    from public.perfis p join auth.users u on u.id = p.id
   where public.e_dono()
   order by u.last_sign_in_at desc nulls last;
$$;
revoke execute on function public.lista_usuarios() from anon;
grant execute on function public.lista_usuarios() to authenticated;

-- ---------- Pontos sugeridos e aprovados ----------
-- Pontos aprovados pela moderação aparecem no mapa como "ponto da comunidade"
create or replace view public.pontos_comunidade as
select s.id, s.nome, s.cidade, s.tipo_ponto as tipo, s.lat, s.lon, s.especies, s.comentario, s.foto_path, p.apelido, s.decidido_em
  from public.sugestoes s join public.perfis p on p.id = s.usuario_id
 where s.tipo = 'ponto' and s.status = 'aprovada' and s.lat is not null;
grant select on public.pontos_comunidade to anon, authenticated;

-- Moderador pode corrigir a sugestão antes de aprovar
drop policy if exists sug_decidir on public.sugestoes;
create policy sug_decidir on public.sugestoes for update using (public.e_moderador()) with check (public.e_moderador());
drop policy if exists sug_apagar on public.sugestoes;
create policy sug_apagar on public.sugestoes for delete using (usuario_id = auth.uid() or public.e_moderador());

-- Limite simples: 10 sugestões por dia por pessoa
create or replace function public.limitar_sugestoes()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.sugestoes where usuario_id = new.usuario_id and criado_em > now() - interval '1 day') >= 10 then
    raise exception 'Limite de 10 sugestões por dia atingido.';
  end if;
  new.status := 'pendente'; new.decidido_por := null; new.decidido_em := null;
  return new;
end $$;
drop trigger if exists limitar_sugestoes on public.sugestoes;
create trigger limitar_sugestoes before insert on public.sugestoes
  for each row execute function public.limitar_sugestoes();

grant select, insert, update, delete on public.sugestoes to authenticated;
