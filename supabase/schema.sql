-- SEVARA · estructura de la base de datos en Supabase
-- Pegá todo este archivo en Supabase → SQL Editor → Run (se puede ejecutar más de una vez).

create table if not exists public.categories (
  id text primary key,
  name text not null,
  position integer not null default 0
);

create table if not exists public.products (
  id text primary key,
  name text not null,
  category text not null,
  price numeric not null default 0,
  currency text not null default 'USD',
  description text not null default '',
  images jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  available boolean not null default true,
  created_at bigint not null default (extract(epoch from now()) * 1000)::bigint
);
create index if not exists products_category_idx on public.products (category);

-- ajustes de la tienda y contraseña del admin (clave/valor)
create table if not exists public.settings (
  key text primary key,
  value jsonb not null
);

-- Seguridad: sin políticas, nadie puede leer ni escribir con la clave pública.
-- Solo el servidor de la web (con la clave secreta) accede a estos datos.
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.settings enable row level security;

-- Carpeta pública para las fotos de los productos
insert into storage.buckets (id, name, public, file_size_limit)
values ('products', 'products', true, 5242880)
on conflict (id) do nothing;

-- Categorías iniciales
insert into public.categories (id, name, position) values
  ('tecnologia', 'Tecnología', 0),
  ('hogar', 'Hogar', 1),
  ('moda', 'Moda', 2),
  ('belleza', 'Belleza', 3),
  ('deportes', 'Deportes', 4),
  ('herramientas', 'Herramientas', 5)
on conflict (id) do nothing;

-- OPCIONAL: productos de ejemplo (borrá las barras /* y */ para usarlos)
/*
insert into public.products (id, name, category, price, description, created_at) values
  ('p1', 'Auriculares inalámbricos con cancelación de ruido', 'tecnologia', 49, '30 horas de batería y estuche de carga.', 6),
  ('p2', 'Lámpara de escritorio LED', 'hogar', 28, 'Luz regulable en tres tonos, base de metal y carga inalámbrica integrada.', 5),
  ('p3', 'Set de organizadores de cocina', 'hogar', 22, 'Ocho piezas apilables en acero inoxidable.', 4)
on conflict (id) do nothing;
*/
