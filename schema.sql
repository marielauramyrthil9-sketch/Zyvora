-- ZYVORA MVP schema. Execute in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Lecteur',
  bio text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text not null default '',
  genre text not null,
  cover_url text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  title text not null,
  content text not null default '',
  chapter_number integer not null check (chapter_number > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(book_id, chapter_number)
);

create table if not exists public.library (
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, book_id)
);

create table if not exists public.reading_progress (
  user_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  last_chapter_number integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key(user_id, book_id)
);

-- Create profile automatically at signup.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name)
  values(new.id, coalesce(new.raw_user_meta_data->>'display_name', 'Lecteur'));
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.books enable row level security;
alter table public.chapters enable row level security;
alter table public.library enable row level security;
alter table public.reading_progress enable row level security;

create policy "Profiles are readable" on public.profiles for select using (true);
create policy "Users update own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "Published books readable by everyone" on public.books for select using (published = true or auth.uid() = author_id);
create policy "Authors create own books" on public.books for insert with check (auth.uid() = author_id);
create policy "Authors update own books" on public.books for update using (auth.uid() = author_id) with check (auth.uid() = author_id);
create policy "Authors delete own books" on public.books for delete using (auth.uid() = author_id);

create policy "Published chapters readable" on public.chapters for select using (
  exists(select 1 from public.books b where b.id = book_id and (b.published = true or b.author_id = auth.uid()))
);
create policy "Authors add chapters to own books" on public.chapters for insert with check (
  exists(select 1 from public.books b where b.id = book_id and b.author_id = auth.uid())
);
create policy "Authors edit chapters in own books" on public.chapters for update using (
  exists(select 1 from public.books b where b.id = book_id and b.author_id = auth.uid())
) with check (
  exists(select 1 from public.books b where b.id = book_id and b.author_id = auth.uid())
);
create policy "Authors delete chapters in own books" on public.chapters for delete using (
  exists(select 1 from public.books b where b.id = book_id and b.author_id = auth.uid())
);

create policy "Users manage own library" on public.library for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users manage own progress" on public.reading_progress for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage: create a public bucket named "book-covers" in Supabase Storage.
-- Restrict uploads to authenticated users using Storage policies in the dashboard.
