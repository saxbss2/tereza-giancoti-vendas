-- Rode no Supabase: SQL Editor > New query > Run.
-- Cria tabelas, regras de acesso (RLS) e o perfil de administradora.

create extension if not exists pgcrypto;

-- Perfis (ligados ao login). is_admin = true só para a Tereza.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  telefone text unique,
  nome text,
  is_admin boolean not null default false,
  criado_em timestamptz not null default now()
);

create table if not exists public.imoveis (
  id uuid primary key default gen_random_uuid(),
  titulo text not null, bairro text not null, cidade text not null default 'Betim',
  valor numeric not null check (valor > 0), area int default 0,
  quartos int default 0, vagas int default 0,
  foto text default '', descricao text default '',
  status text not null default 'ativo' check (status in ('ativo','pausado')),
  criado_em timestamptz not null default now()
);

create table if not exists public.perfumes (
  id uuid primary key default gen_random_uuid(),
  nome text not null, descricao text default '', foto text default '',
  preco numeric not null check (preco > 0), volume_ml int default 0,
  estoque int not null default 0 check (estoque >= 0),
  checkout_url text default '',           -- link de pagamento da Cakto (pay.cakto.com.br/...)
  status text not null default 'ativo' check (status in ('ativo','pausado')),
  criado_em timestamptz not null default now()
);

-- Dia da agenda definido pela Tereza ('disponivel' ou 'indisponivel'). Sem linha = padrão da semana.
create table if not exists public.agenda (
  dia date primary key,
  status text not null check (status in ('disponivel','indisponivel'))
);

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  email text not null, telefone text not null,
  imovel_id uuid references public.imoveis(id) on delete set null,
  imovel_titulo text, imovel_local text,
  dia date not null,
  criado_em timestamptz not null default now()
);

create table if not exists public.pedidos (
  id uuid primary key default gen_random_uuid(),
  perfume_id uuid references public.perfumes(id) on delete set null,
  produto_nome text not null, quantidade int not null check (quantidade > 0),
  total numeric not null, pagamento text not null,
  cliente_nome text not null, cliente_email text not null, cliente_telefone text not null,
  status text not null default 'aguardando' check (status in ('aguardando','pago','cancelado')),
  criado_em timestamptz not null default now()
);

-- Contatos e ações para o dashboard (WhatsApp, Instagram, agendamentos, pedidos)
create table if not exists public.eventos (
  id bigint generated always as identity primary key,
  tipo text not null check (tipo in ('contato','agendamento','pedido')),
  canal text,
  criado_em timestamptz not null default now()
);

-- Função: quem é admin?
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

-- Cria perfil automaticamente no cadastro
create or replace function public.novo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, telefone, nome)
  values (new.id, new.email, new.raw_user_meta_data->>'telefone', new.raw_user_meta_data->>'nome');
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.novo_usuario();

-- Regras de acesso
alter table public.profiles enable row level security;
alter table public.imoveis enable row level security;
alter table public.perfumes enable row level security;
alter table public.agenda enable row level security;
alter table public.leads enable row level security;
alter table public.pedidos enable row level security;
alter table public.eventos enable row level security;

create policy "perfil proprio" on public.profiles for select using (id = auth.uid() or public.is_admin());

create policy "imoveis publicos" on public.imoveis for select using (status = 'ativo' or public.is_admin());
create policy "imoveis admin" on public.imoveis for all using (public.is_admin()) with check (public.is_admin());

create policy "perfumes publicos" on public.perfumes for select using (status = 'ativo' or public.is_admin());
create policy "perfumes admin" on public.perfumes for all using (public.is_admin()) with check (public.is_admin());

create policy "agenda publica" on public.agenda for select using (true);
create policy "agenda admin" on public.agenda for all using (public.is_admin()) with check (public.is_admin());

-- Cliente só grava; só a admin lê
create policy "leads cliente grava" on public.leads for insert with check (true);
create policy "leads admin le" on public.leads for select using (public.is_admin());
create policy "leads admin apaga" on public.leads for delete using (public.is_admin());

create policy "pedidos cliente grava" on public.pedidos for insert with check (true);
create policy "pedidos admin" on public.pedidos for all using (public.is_admin()) with check (public.is_admin());

create policy "eventos cliente grava" on public.eventos for insert with check (true);
create policy "eventos admin le" on public.eventos for select using (public.is_admin());

-- Depois de criar a sua conta pelo site, promova a Tereza (troque o e-mail):
-- update public.profiles set is_admin = true where email = 'email-da-tereza@exemplo.com';
