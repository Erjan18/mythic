
-- Roles
create type public.app_role as enum ('admin', 'user');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique not null,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.profiles to anon, authenticated;
grant insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Profiles are viewable by everyone" on public.profiles for select using (true);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null default 'user',
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "Users can view own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

-- Auto profile + default role on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)));
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Categories
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  description text,
  icon text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
grant select on public.categories to anon, authenticated;
grant all on public.categories to service_role;
alter table public.categories enable row level security;
create policy "Categories viewable by everyone" on public.categories for select using (true);
create policy "Admins manage categories" on public.categories for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

-- Legends
create table public.legends (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text not null,
  full_text text not null,
  origin text,
  era text,
  region text,
  latitude numeric,
  longitude numeric,
  characters text[] default '{}',
  fun_facts text[] default '{}',
  image_url text,
  audio_url text,
  category_id uuid references public.categories(id) on delete set null,
  views_count int not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.legends to anon, authenticated;
grant all on public.legends to service_role;
alter table public.legends enable row level security;
create policy "Legends viewable by everyone" on public.legends for select using (true);
create policy "Admins manage legends" on public.legends for all to authenticated
  using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));

create index legends_category_idx on public.legends(category_id);
create index legends_views_idx on public.legends(views_count desc);

-- Comments
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  legend_id uuid not null references public.legends(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);
grant select on public.comments to anon, authenticated;
grant insert, delete on public.comments to authenticated;
grant all on public.comments to service_role;
alter table public.comments enable row level security;
create policy "Comments viewable by everyone" on public.comments for select using (true);
create policy "Authenticated can insert comments" on public.comments for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can delete own comments" on public.comments for delete to authenticated using (auth.uid() = user_id);
create policy "Admins can delete any comment" on public.comments for delete to authenticated using (public.has_role(auth.uid(),'admin'));

-- Ratings
create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  legend_id uuid not null references public.legends(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating int not null check (rating between 1 and 5),
  created_at timestamptz not null default now(),
  unique (legend_id, user_id)
);
grant select on public.ratings to anon, authenticated;
grant insert, update, delete on public.ratings to authenticated;
grant all on public.ratings to service_role;
alter table public.ratings enable row level security;
create policy "Ratings viewable by everyone" on public.ratings for select using (true);
create policy "Users manage own ratings" on public.ratings for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Favorites
create table public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  legend_id uuid not null references public.legends(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, legend_id)
);
grant select, insert, delete on public.favorites to authenticated;
grant all on public.favorites to service_role;
alter table public.favorites enable row level security;
create policy "Users view own favorites" on public.favorites for select to authenticated using (auth.uid() = user_id);
create policy "Users add favorites" on public.favorites for insert to authenticated with check (auth.uid() = user_id);
create policy "Users remove favorites" on public.favorites for delete to authenticated using (auth.uid() = user_id);

-- View history
create table public.view_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  legend_id uuid not null references public.legends(id) on delete cascade,
  viewed_at timestamptz not null default now()
);
grant select, insert, delete on public.view_history to authenticated;
grant all on public.view_history to service_role;
alter table public.view_history enable row level security;
create policy "Users view own history" on public.view_history for select to authenticated using (auth.uid() = user_id);
create policy "Users insert own history" on public.view_history for insert to authenticated with check (auth.uid() = user_id);
create policy "Users delete own history" on public.view_history for delete to authenticated using (auth.uid() = user_id);
create index view_history_user_idx on public.view_history(user_id, viewed_at desc);

-- Increment views helper
create or replace function public.increment_legend_views(legend_uuid uuid)
returns void language sql security definer set search_path = public as $$
  update public.legends set views_count = views_count + 1 where id = legend_uuid;
$$;
grant execute on function public.increment_legend_views(uuid) to anon, authenticated;
