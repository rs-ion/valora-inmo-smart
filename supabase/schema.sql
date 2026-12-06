-- Valora Inmo Smart — Esquema PostgreSQL para Supabase
-- Ejecuta este script completo en el SQL Editor de tu proyecto Supabase.

create extension if not exists pgcrypto;

-- 1. Leads de Propietarios y Pool C2C
create table if not exists public.leads_propietarios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text not null,
  telefono text,
  comuna text not null,
  sector text not null,
  tipo_propiedad text not null default 'Departamento' check (tipo_propiedad in ('Departamento', 'Casa')),
  m2 numeric(10, 2) not null check (m2 > 0),
  dormitorios int not null default 2,
  banos int not null default 2,
  estacionamientos int not null default 1,
  estado text not null check (estado in ('Nuevo / Remodelado', 'Muy Bueno', 'Bueno', 'A Remodelar')),
  valor_estimado_uf numeric(12, 2) not null,
  valor_min_uf numeric(12, 2) not null,
  valor_max_uf numeric(12, 2) not null,
  valor_uf_dia numeric(10, 2) not null,
  publicado_pool boolean not null default false,
  aprobado_admin boolean not null default false,
  reporte_ia text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

-- 2. Leads de Compradores (capacidad financiera real)
create table if not exists public.leads_compradores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  email text not null,
  telefono text,
  comuna text not null,
  sector_preferencia text,
  m2_min numeric(10, 2) not null default 45,
  renta_liquida_clp numeric(14, 0),
  pie_uf numeric(12, 2) not null,
  banco text not null default 'Referencial Mercado',
  tasa numeric(5, 2) not null default 4.0,
  plazo_anos int not null default 25,
  capacidad_compra_uf numeric(12, 2) not null,
  presupuesto_uf numeric(12, 2) not null,
  con_preaprobacion boolean not null default false,
  resumen_ia text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  created_at timestamptz not null default now()
);

-- 3. Comparables de Mercado (UF/m2 por comuna y sector)
create table if not exists public.comparables (
  id uuid primary key default gen_random_uuid(),
  comuna text not null,
  sector text not null,
  tipo_propiedad text not null default 'Departamento' check (tipo_propiedad in ('Departamento', 'Casa')),
  m2 numeric(10, 2) not null check (m2 > 0),
  estado text not null check (estado in ('Nuevo / Remodelado', 'Muy Bueno', 'Bueno', 'A Remodelar')),
  valor_uf numeric(12, 2) not null check (valor_uf > 0),
  uf_m2 numeric(10, 2) generated always as (round((valor_uf / nullif(m2, 0))::numeric, 2)) stored,
  fuente text not null default 'CBR / Portales / Valora Inmo',
  created_at timestamptz not null default now()
);

-- 4. Matches C2C (cruce Propiedad <-> Comprador)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  propiedad_id uuid not null references public.leads_propietarios(id) on delete cascade,
  comprador_id uuid not null references public.leads_compradores(id) on delete cascade,
  compatibilidad_pct int not null default 85 check (compatibilidad_pct between 0 and 100),
  estado_match text not null default 'nuevo' check (estado_match in ('nuevo', 'contactado', 'visita_agendada', 'cerrado', 'descartado')),
  notas text,
  created_at timestamptz not null default now()
);

-- 5. Cache diario de la UF (respaldo de mindicador.cl)
create table if not exists public.uf_cache (
  fecha date primary key,
  valor numeric(10, 2) not null,
  fuente text not null default 'mindicador.cl',
  updated_at timestamptz not null default now()
);

-- Indices para consultas rapidas
create index if not exists idx_propietarios_comuna on public.leads_propietarios (comuna, publicado_pool, aprobado_admin);
create index if not exists idx_compradores_comuna on public.leads_compradores (comuna, capacidad_compra_uf);
create index if not exists idx_comparables_comuna_sector on public.comparables (comuna, sector);
create index if not exists idx_matches_estado on public.matches (estado_match, created_at desc);

-- Vista publica del Pool C2C (sin PII de propietarios)
create or replace view public.pool_propiedades_publicas as
select
  id,
  comuna,
  sector,
  tipo_propiedad,
  m2,
  dormitorios,
  banos,
  estacionamientos,
  estado,
  valor_estimado_uf,
  valor_min_uf,
  valor_max_uf,
  created_at
from public.leads_propietarios
where publicado_pool = true and aprobado_admin = true;

-- Habilitar Row Level Security (RLS)
alter table public.leads_propietarios enable row level security;
alter table public.leads_compradores enable row level security;
alter table public.comparables enable row level security;
alter table public.matches enable row level security;
alter table public.uf_cache enable row level security;

-- Politicas RLS
-- Comparables y UF cache: lectura publica
drop policy if exists "comparables_public_read" on public.comparables;
create policy "comparables_public_read"
  on public.comparables for select
  to anon, authenticated
  using (true);

drop policy if exists "uf_cache_public_read" on public.uf_cache;
create policy "uf_cache_public_read"
  on public.uf_cache for select
  to anon, authenticated
  using (true);

drop policy if exists "uf_cache_public_upsert" on public.uf_cache;
create policy "uf_cache_public_upsert"
  on public.uf_cache for all
  to anon, authenticated
  using (true)
  with check (true);

-- Leads propietarios: visitantes pueden insertar y publicar en pool via API, solo admin autenticado lee todo
drop policy if exists "propietarios_anon_insert" on public.leads_propietarios;
create policy "propietarios_anon_insert"
  on public.leads_propietarios for insert
  to anon, authenticated
  with check (true);

drop policy if exists "propietarios_public_pool_select" on public.leads_propietarios;
create policy "propietarios_public_pool_select"
  on public.leads_propietarios for select
  to anon
  using (publicado_pool = true and aprobado_admin = true);

drop policy if exists "propietarios_anon_pool_optin" on public.leads_propietarios;
create policy "propietarios_anon_pool_optin"
  on public.leads_propietarios for update
  to anon
  using (true)
  with check (true);

drop policy if exists "propietarios_admin_all" on public.leads_propietarios;
create policy "propietarios_admin_all"
  on public.leads_propietarios for all
  to authenticated
  using (true)
  with check (true);

-- Leads compradores: visitantes pueden insertar, solo admin autenticado lee todo
drop policy if exists "compradores_anon_insert" on public.leads_compradores;
create policy "compradores_anon_insert"
  on public.leads_compradores for insert
  to anon, authenticated
  with check (true);

drop policy if exists "compradores_admin_all" on public.leads_compradores;
create policy "compradores_admin_all"
  on public.leads_compradores for all
  to authenticated
  using (true)
  with check (true);

-- Matches: visitantes pueden crear match de interes, admin gestiona todos
drop policy if exists "matches_anon_insert" on public.matches;
create policy "matches_anon_insert"
  on public.matches for insert
  to anon, authenticated
  with check (true);

drop policy if exists "matches_admin_all" on public.matches;
create policy "matches_admin_all"
  on public.matches for all
  to authenticated
  using (true)
  with check (true);

drop policy if exists "comparables_admin_write" on public.comparables;
create policy "comparables_admin_write"
  on public.comparables for all
  to authenticated
  using (true)
  with check (true);
