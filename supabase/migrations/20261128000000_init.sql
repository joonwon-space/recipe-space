-- Recipe Space 초기 스키마
-- 정책 근거: docs/policy.md

create extension if not exists citext;
create extension if not exists pg_trgm;

-- ---------------------------------------------------------------------------
-- 공통: updated_at 자동 갱신
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: 닉네임 (중복 불가, 변경 가능)
-- 첫 로그인 후 닉네임 설정 화면에서 생성한다. 행이 없으면 온보딩으로 보낸다.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname citext not null unique
    check (char_length(nickname) between 2 and 12 and nickname ~ '^[가-힣A-Za-z0-9]+$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "profiles: 누구나 조회" on public.profiles
  for select using (true);
create policy "profiles: 본인 생성" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()));
create policy "profiles: 본인 수정" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- tags: 운영자가 관리하는 고정 목록 (사용자는 고르기만 한다)
-- ---------------------------------------------------------------------------
create table public.tags (
  id smallint generated always as identity primary key,
  name text not null unique,
  sort_order smallint not null default 0
);

alter table public.tags enable row level security;
create policy "tags: 누구나 조회" on public.tags for select using (true);

insert into public.tags (name, sort_order) values
  ('한식', 1), ('국·찌개', 2), ('양식', 3), ('중식', 4),
  ('일식', 5), ('디저트', 6), ('간단요리', 7), ('비건', 8);

-- ---------------------------------------------------------------------------
-- recipes
-- ---------------------------------------------------------------------------
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 60),
  description text check (char_length(description) <= 500),
  servings smallint not null default 2 check (servings between 1 and 20),
  cook_minutes smallint check (cook_minutes between 1 and 1440),
  difficulty text not null default 'easy' check (difficulty in ('easy', 'normal', 'hard')),
  ingredients text[] not null check (cardinality(ingredients) between 1 and 50),
  steps text[] not null check (cardinality(steps) between 1 and 30),
  video_url text check (
    video_url ~ '^https://(www\.|m\.)?(youtube\.com/(watch\?v=|shorts/)|youtu\.be/)[A-Za-z0-9_-]{11}'
  ),
  favorite_count integer not null default 0,
  search_text text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index recipes_created_at_idx on public.recipes (created_at desc);
create index recipes_popular_idx on public.recipes (favorite_count desc, created_at desc);
create index recipes_author_idx on public.recipes (author_id, created_at desc);
create index recipes_search_trgm_idx on public.recipes using gin (search_text gin_trgm_ops);

-- 제목 + 재료를 검색용 텍스트로 합친다 (array_to_string은 generated column에 못 써서 트리거 사용)
create or replace function public.recipes_before_write()
returns trigger
language plpgsql
as $$
begin
  new.search_text := lower(new.title || ' ' || array_to_string(new.ingredients, ' '));
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger recipes_before_write
  before insert or update on public.recipes
  for each row execute function public.recipes_before_write();

alter table public.recipes enable row level security;

create policy "recipes: 누구나 조회" on public.recipes
  for select using (true);
create policy "recipes: 본인 작성" on public.recipes
  for insert to authenticated with check (author_id = (select auth.uid()));
create policy "recipes: 작성자만 수정" on public.recipes
  for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "recipes: 작성자만 삭제" on public.recipes
  for delete to authenticated using (author_id = (select auth.uid()));

-- favorite_count, search_text 는 클라이언트가 직접 쓰지 못하게 컬럼 권한을 좁힌다
revoke insert, update on public.recipes from anon, authenticated;
grant insert (author_id, title, description, servings, cook_minutes, difficulty, ingredients, steps, video_url)
  on public.recipes to authenticated;
grant update (title, description, servings, cook_minutes, difficulty, ingredients, steps, video_url)
  on public.recipes to authenticated;

-- ---------------------------------------------------------------------------
-- recipe_tags
-- ---------------------------------------------------------------------------
create table public.recipe_tags (
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  tag_id smallint not null references public.tags (id) on delete cascade,
  primary key (recipe_id, tag_id)
);

create index recipe_tags_tag_idx on public.recipe_tags (tag_id, recipe_id);

-- 레시피 작성자인지 확인 (RLS 하위 정책에서 재사용)
create or replace function public.is_recipe_author(p_recipe_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.recipes r
    where r.id = p_recipe_id and r.author_id = (select auth.uid())
  );
$$;

alter table public.recipe_tags enable row level security;

create policy "recipe_tags: 누구나 조회" on public.recipe_tags
  for select using (true);
create policy "recipe_tags: 작성자만 추가" on public.recipe_tags
  for insert to authenticated with check (public.is_recipe_author(recipe_id));
create policy "recipe_tags: 작성자만 삭제" on public.recipe_tags
  for delete to authenticated using (public.is_recipe_author(recipe_id));

-- ---------------------------------------------------------------------------
-- recipe_images: 최대 10장, position 0 이 대표 사진
-- ---------------------------------------------------------------------------
create table public.recipe_images (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  storage_path text not null unique,
  position smallint not null check (position between 0 and 9),
  created_at timestamptz not null default now(),
  unique (recipe_id, position) deferrable initially deferred
);

alter table public.recipe_images enable row level security;

create policy "recipe_images: 누구나 조회" on public.recipe_images
  for select using (true);
create policy "recipe_images: 작성자만 추가" on public.recipe_images
  for insert to authenticated with check (public.is_recipe_author(recipe_id));
create policy "recipe_images: 작성자만 수정" on public.recipe_images
  for update to authenticated
  using (public.is_recipe_author(recipe_id)) with check (public.is_recipe_author(recipe_id));
create policy "recipe_images: 작성자만 삭제" on public.recipe_images
  for delete to authenticated using (public.is_recipe_author(recipe_id));

-- ---------------------------------------------------------------------------
-- favorites: 저장(즐겨찾기). 목록은 본인만 보고, 개수는 recipes.favorite_count 로 공개
-- ---------------------------------------------------------------------------
create table public.favorites (
  user_id uuid not null references public.profiles (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, recipe_id)
);

create index favorites_user_recent_idx on public.favorites (user_id, created_at desc);
create index favorites_recipe_idx on public.favorites (recipe_id);

alter table public.favorites enable row level security;

create policy "favorites: 본인만 조회" on public.favorites
  for select to authenticated using (user_id = (select auth.uid()));
create policy "favorites: 본인만 추가" on public.favorites
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "favorites: 본인만 삭제" on public.favorites
  for delete to authenticated using (user_id = (select auth.uid()));

-- 저장 수는 트리거로만 바꾼다 (동시에 눌러도 원자적으로 증감)
create or replace function public.favorites_sync_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.recipes set favorite_count = favorite_count + 1 where id = new.recipe_id;
  elsif tg_op = 'DELETE' then
    update public.recipes set favorite_count = greatest(favorite_count - 1, 0) where id = old.recipe_id;
  end if;
  return null;
end;
$$;

create trigger favorites_sync_count
  after insert or delete on public.favorites
  for each row execute function public.favorites_sync_count();

-- ---------------------------------------------------------------------------
-- Data API 권한
-- 새 프로젝트는 public 스키마 테이블을 API에 자동으로 열지 않을 수 있어서 명시적으로 준다.
-- 실제 행 단위 접근은 위 RLS 정책이 결정한다.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.tags, public.recipes, public.recipe_tags, public.recipe_images
  to anon, authenticated;

grant insert, update on public.profiles to authenticated;
grant delete on public.recipes to authenticated;  -- insert/update 는 위에서 컬럼 단위로 줬다
grant insert, delete on public.recipe_tags to authenticated;
grant insert, update, delete on public.recipe_images to authenticated;
grant select, insert, delete on public.favorites to authenticated;

grant execute on function public.is_recipe_author(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Storage: recipe-images 버킷
-- 경로 규칙: {recipe_id}/{uuid}.{ext}  → 이름이 겹쳐도 덮어쓰지 않는다
-- 읽기는 공개, 쓰기·삭제는 해당 레시피 작성자만
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('recipe-images', 'recipe-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "recipe-images: 작성자만 업로드" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'recipe-images'
    and public.is_recipe_author(((storage.foldername(name))[1])::uuid)
  );

create policy "recipe-images: 작성자만 수정" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'recipe-images'
    and public.is_recipe_author(((storage.foldername(name))[1])::uuid)
  );

create policy "recipe-images: 작성자만 삭제" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'recipe-images'
    and public.is_recipe_author(((storage.foldername(name))[1])::uuid)
  );
