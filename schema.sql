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
-- ==========================================
-- ZYVORA : likes, commentaires et messages
-- ==========================================

create table if not exists public.book_likes (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(book_id, user_id)
);

create table if not exists public.book_comments (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 5000),
  created_at timestamptz not null default now()
);

create table if not exists public.author_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  book_id uuid references public.books(id) on delete set null,
  kind text not null default 'message',
  subject text not null default '',
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id)
);

create index if not exists book_likes_book_idx
on public.book_likes(book_id);

create index if not exists book_comments_book_idx
on public.book_comments(book_id);

create index if not exists author_messages_recipient_idx
on public.author_messages(recipient_id);

alter table public.book_likes enable row level security;
alter table public.book_comments enable row level security;
alter table public.author_messages enable row level security;

drop policy if exists "Likes are readable" on public.book_likes;
create policy "Likes are readable"
on public.book_likes for select using (true);

drop policy if exists "Users add own likes" on public.book_likes;
create policy "Users add own likes"
on public.book_likes for insert
with check (auth.uid() = user_id);

drop policy if exists "Users delete own likes" on public.book_likes;
create policy "Users delete own likes"
on public.book_likes for delete
using (auth.uid() = user_id);

drop policy if exists "Comments are readable" on public.book_comments;
create policy "Comments are readable"
on public.book_comments for select using (true);

drop policy if exists "Users add own comments" on public.book_comments;
create policy "Users add own comments"
on public.book_comments for insert
with check (auth.uid() = user_id);

drop policy if exists "Users edit own comments" on public.book_comments;
create policy "Users edit own comments"
on public.book_comments for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "Users delete own comments" on public.book_comments;
create policy "Users delete own comments"
on public.book_comments for delete
using (auth.uid() = user_id);

drop policy if exists "Users read their messages" on public.author_messages;
create policy "Users read their messages"
on public.author_messages for select
using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Users send messages" on public.author_messages;
create policy "Users send messages"
on public.author_messages for insert
with check (auth.uid() = sender_id and sender_id <> recipient_id);

drop policy if exists "Recipients mark messages read" on public.author_messages;
create policy "Recipients mark messages read"
on public.author_messages for update
using (auth.uid() = recipient_id)
with check (auth.uid() = recipient_id);

-- Synchronisation des profils
create or replace function public.sync_profile_metadata()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles
  set avatar_url = new.raw_user_meta_data->>'avatar_url',
      display_name = coalesce(
        nullif(new.raw_user_meta_data->>'display_name',''),
        display_name
      )
  where id = new.id;
  return new;
end;
$$;

drop trigger if exists sync_profile_metadata_trigger on auth.users;
create trigger sync_profile_metadata_trigger
after update of raw_user_meta_data on auth.users
for each row execute function public.sync_profile_metadata();

-- Empêcher la publication sans chapitre non vide
create or replace function public.check_book_before_publish()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.published = true and not exists (
    select 1
    from public.chapters c
    where c.book_id = new.id
      and char_length(trim(c.content)) > 0
  ) then
    raise exception
      'Impossible de publier : ajoute et enregistre au moins un chapitre non vide.';
  end if;
  return new;
end;
$$;

drop trigger if exists check_book_before_publish_trigger on public.books;
create trigger check_book_before_publish_trigger
before insert or update of published on public.books
for each row
when (new.published = true)
execute function public.check_book_before_publish();
