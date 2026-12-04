-- =====================================================================
-- PescaDicas · Banco da comunidade (Supabase / Postgres)
-- Como usar: Supabase > SQL Editor > New query > cole tudo > Run.
-- Pode rodar de novo sem quebrar (usa "if not exists" / "or replace").
--
-- Pontos oficiais e espécies continuam em data/pontos.json e
-- data/especies.json. Aqui ficam só os dados dos usuários.
-- ponto_id e especie_id usam os mesmos "id" desses arquivos.
-- =====================================================================

-- ---------- Perfis ----------
create table if not exists public.perfis (
  id          uuid primary key references auth.users (id) on delete cascade,
  apelido     text unique not null check (char_length(apelido) between 3 and 30),
  cidade      text check (char_length(cidade) <= 60),
  avatar_url  text,
  papel       text not null default 'pescador'
              check (papel in ('pescador', 'confirmado', 'moderador', 'dono')),
  criado_em   timestamptz not null default now()
);

-- Cria o perfil automaticamente no primeiro login
create or replace function public.criar_perfil()
returns trigger language plpgsql security definer set search_path = public as $$
declare base text;
begin
  base := lower(regexp_replace(split_part(coalesce(new.email, 'pescador'), '@', 1), '[^a-z0-9_]', '', 'g'));
  if char_length(base) < 3 then base := 'pescador'; end if;
  insert into public.perfis (id, apelido)
  values (new.id, left(base, 22) || '_' || substr(md5(new.id::text), 1, 4))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario after insert on auth.users
  for each row execute function public.criar_perfil();

-- Quem modera (moderador ou dono)
create or replace function public.e_moderador()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel in ('moderador', 'dono'));
$$;

-- Só o dono do site
create or replace function public.e_dono()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfis where id = auth.uid() and papel = 'dono');
$$;

-- Só o dono muda papéis pelo site. Pelo SQL Editor do Supabase (sem usuário logado) também pode.
create or replace function public.proteger_papel()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.papel is distinct from old.papel and auth.uid() is not null and not public.e_dono() then
    new.papel := old.papel;
  end if;
  return new;
end $$;

drop trigger if exists proteger_papel on public.perfis;
create trigger proteger_papel before update on public.perfis
  for each row execute function public.proteger_papel();

-- ---------- "Já peguei aqui" ----------
create table if not exists public.ja_peguei (
  usuario_id  uuid not null references public.perfis (id) on delete cascade,
  ponto_id    text not null check (char_length(ponto_id) <= 80),
  especie_id  text not null check (char_length(especie_id) <= 40),
  criado_em   timestamptz not null default now(),
  primary key (usuario_id, ponto_id, especie_id)
);

-- ---------- Capturas ----------
create table if not exists public.capturas (
  id            uuid primary key default gen_random_uuid(),
  usuario_id    uuid not null references public.perfis (id) on delete cascade,
  ponto_id      text not null check (char_length(ponto_id) <= 80),
  especie_id    text not null check (char_length(especie_id) <= 40),
  foto_path     text not null,
  capturado_em  timestamptz not null,
  isca          text check (char_length(isca) <= 80),
  montagem      text check (char_length(montagem) <= 80),
  solto         boolean not null default false,
  privacidade   text not null default 'so_local'
                check (privacidade in ('publica', 'so_local', 'privada')),
  lat           double precision check (lat between -90 and 90),
  lon           double precision check (lon between -180 and 180),
  observacao    text check (char_length(observacao) <= 500),
  status        text not null default 'pendente'
                check (status in ('pendente', 'publicada', 'confirmada', 'recusada')),
  criado_em     timestamptz not null default now()
);
create index if not exists capturas_ponto on public.capturas (ponto_id, status);
create index if not exists capturas_usuario on public.capturas (usuario_id);

-- Novas capturas: o usuário não escolhe o status.
-- Pescador "confirmado" publica direto; os demais entram como pendente.
create or replace function public.preparar_captura()
returns trigger language plpgsql security definer set search_path = public as $$
declare recentes int;
begin
  select count(*) into recentes from public.capturas
   where usuario_id = new.usuario_id and criado_em > now() - interval '1 hour';
  if recentes >= 20 then
    raise exception 'Limite de 20 capturas por hora atingido.';
  end if;
  if exists (select 1 from public.perfis where id = new.usuario_id and papel in ('confirmado', 'moderador', 'dono')) then
    new.status := 'publicada';
  else
    new.status := 'pendente';
  end if;
  new.criado_em := now();
  return new;
end $$;

drop trigger if exists preparar_captura on public.capturas;
create trigger preparar_captura before insert on public.capturas
  for each row execute function public.preparar_captura();

-- Edições: só moderador muda o status (ou o SQL Editor); o autor da captura muda o resto
create or replace function public.proteger_captura()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status and auth.uid() is not null and not public.e_moderador() then
    new.status := old.status;
  end if;
  new.usuario_id := old.usuario_id;
  return new;
end $$;

drop trigger if exists proteger_captura on public.capturas;
create trigger proteger_captura before update on public.capturas
  for each row execute function public.proteger_captura();

-- ---------- Confirmações da comunidade ----------
create table if not exists public.confirmacoes (
  captura_id  uuid not null references public.capturas (id) on delete cascade,
  usuario_id  uuid not null references public.perfis (id) on delete cascade,
  concorda    boolean not null,
  criado_em   timestamptz not null default now(),
  primary key (captura_id, usuario_id)
);

-- Duas confirmações de outros pescadores = "confirmada"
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

drop trigger if exists contar_confirmacoes on public.confirmacoes;
create trigger contar_confirmacoes after insert on public.confirmacoes
  for each row execute function public.contar_confirmacoes();

-- ---------- Sugestões (ponto novo ou espécie num ponto) ----------
create table if not exists public.sugestoes (
  id            uuid primary key default gen_random_uuid(),
  usuario_id    uuid not null references public.perfis (id) on delete cascade,
  tipo          text not null check (tipo in ('ponto', 'especie')),
  ponto_id      text check (char_length(ponto_id) <= 80),
  nome          text check (char_length(nome) <= 100),
  cidade        text check (char_length(cidade) <= 60),
  tipo_ponto    text check (tipo_ponto in ('molhe', 'costao', 'praia', 'pier', 'embarcado')),
  lat           double precision check (lat between -90 and 90),
  lon           double precision check (lon between -180 and 180),
  especies      text[] not null default '{}',
  foto_path     text,
  comentario    text check (char_length(comentario) <= 1000),
  status        text not null default 'pendente' check (status in ('pendente', 'aprovada', 'recusada')),
  decidido_por  uuid references public.perfis (id),
  decidido_em   timestamptz,
  criado_em     timestamptz not null default now()
);

-- ---------- Denúncias ----------
create table if not exists public.denuncias (
  id          uuid primary key default gen_random_uuid(),
  usuario_id  uuid not null references public.perfis (id) on delete cascade,
  alvo_tipo   text not null check (alvo_tipo in ('captura', 'sugestao', 'perfil')),
  alvo_id     text not null,
  motivo      text not null check (char_length(motivo) between 3 and 500),
  status      text not null default 'aberta' check (status in ('aberta', 'resolvida')),
  criado_em   timestamptz not null default now()
);

-- ---------- Regras de acesso (Row Level Security) ----------
alter table public.perfis       enable row level security;
alter table public.ja_peguei    enable row level security;
alter table public.capturas     enable row level security;
alter table public.confirmacoes enable row level security;
alter table public.sugestoes    enable row level security;
alter table public.denuncias    enable row level security;

-- perfis: todos veem apelido; cada um edita o seu
drop policy if exists perfis_ler on public.perfis;
create policy perfis_ler on public.perfis for select using (true);
drop policy if exists perfis_editar on public.perfis;
create policy perfis_editar on public.perfis for update using (id = auth.uid() or public.e_moderador());

-- ja_peguei: todos veem; cada um marca e desmarca o seu
drop policy if exists jp_ler on public.ja_peguei;
create policy jp_ler on public.ja_peguei for select using (true);
drop policy if exists jp_inserir on public.ja_peguei;
create policy jp_inserir on public.ja_peguei for insert with check (usuario_id = auth.uid());
drop policy if exists jp_apagar on public.ja_peguei;
create policy jp_apagar on public.ja_peguei for delete using (usuario_id = auth.uid());

-- capturas: a tabela completa (com lat/lon exatos) só o dono e moderadores veem.
-- O público lê pela view capturas_publicas, abaixo.
drop policy if exists cap_ler on public.capturas;
create policy cap_ler on public.capturas for select using (usuario_id = auth.uid() or public.e_moderador());
drop policy if exists cap_inserir on public.capturas;
create policy cap_inserir on public.capturas for insert with check (usuario_id = auth.uid());
drop policy if exists cap_editar on public.capturas;
create policy cap_editar on public.capturas for update using (usuario_id = auth.uid() or public.e_moderador());
drop policy if exists cap_apagar on public.capturas;
create policy cap_apagar on public.capturas for delete using (usuario_id = auth.uid() or public.e_moderador());

-- confirmacoes: todos veem; cada um registra a sua
drop policy if exists conf_ler on public.confirmacoes;
create policy conf_ler on public.confirmacoes for select using (true);
drop policy if exists conf_inserir on public.confirmacoes;
create policy conf_inserir on public.confirmacoes for insert with check (usuario_id = auth.uid());
drop policy if exists conf_apagar on public.confirmacoes;
create policy conf_apagar on public.confirmacoes for delete using (usuario_id = auth.uid());

-- sugestoes: o autor e moderadores veem; moderadores decidem
drop policy if exists sug_ler on public.sugestoes;
create policy sug_ler on public.sugestoes for select using (usuario_id = auth.uid() or public.e_moderador());
drop policy if exists sug_inserir on public.sugestoes;
create policy sug_inserir on public.sugestoes for insert with check (usuario_id = auth.uid() and status = 'pendente');
drop policy if exists sug_decidir on public.sugestoes;
create policy sug_decidir on public.sugestoes for update using (public.e_moderador());

-- denuncias: qualquer usuário denuncia; só moderadores leem e resolvem
drop policy if exists den_inserir on public.denuncias;
create policy den_inserir on public.denuncias for insert with check (usuario_id = auth.uid());
drop policy if exists den_ler on public.denuncias;
create policy den_ler on public.denuncias for select using (public.e_moderador());
drop policy if exists den_resolver on public.denuncias;
create policy den_resolver on public.denuncias for update using (public.e_moderador());

-- ---------- Visões públicas ----------
-- Capturas publicadas, sem expor a posição exata quando o pescador não quis.
create or replace view public.capturas_publicas as
select c.id, c.ponto_id, c.especie_id, c.foto_path, c.capturado_em, c.isca, c.montagem, c.solto,
       c.status, c.criado_em, p.apelido,
       case when c.privacidade = 'publica' then c.lat end as lat,
       case when c.privacidade = 'publica' then c.lon end as lon,
       (select count(*) from public.confirmacoes f where f.captura_id = c.id and f.concorda) as confirmacoes
  from public.capturas c
  join public.perfis p on p.id = c.usuario_id
 where c.status in ('publicada', 'confirmada')
   and c.privacidade <> 'privada';

-- Quantos pescadores já pegaram cada espécie em cada ponto
create or replace view public.ja_peguei_contagem as
select ponto_id, especie_id, count(*)::int as pescadores, max(criado_em) as ultima
  from public.ja_peguei
 group by ponto_id, especie_id;

grant select on public.capturas_publicas to anon, authenticated;
grant select on public.ja_peguei_contagem to anon, authenticated;

-- ---------- Fotos (Storage) ----------
-- Bucket público "fotos". Cada usuário só envia e apaga dentro da própria pasta:
-- fotos/<id do usuário>/<arquivo>.jpg. O site apaga o GPS da foto antes de enviar.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 3145728, array['image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg', 'image/webp'];

drop policy if exists fotos_enviar on storage.objects;
create policy fotos_enviar on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists fotos_apagar on storage.objects;
create policy fotos_apagar on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and ((storage.foldername(name))[1] = auth.uid()::text or public.e_moderador()));

-- =====================================================================
-- DEPOIS do seu primeiro login no site, rode isto trocando o e-mail,
-- para virar o dono do PescaDicas (aprova sugestões e capturas):
--
--   update public.perfis set papel = 'dono'
--    where id = (select id from auth.users where email = 'seu-email@exemplo.com');
-- =====================================================================

-- ---------- Permissões de acesso às tabelas ----------
-- Projetos novos do Supabase não liberam as tabelas sozinhos.
-- Isto abre a porta; quem pode ver ou mudar cada linha continua
-- decidido pelas regras (policies) acima.
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to anon, authenticated;
