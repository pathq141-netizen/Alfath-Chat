-- =====================================================================
-- ALFATH CHAT — FITUR CHAT GRUP
--
-- Cara pakai: Supabase Dashboard -> SQL Editor -> New query ->
-- tempel SELURUH isi file ini -> Run.
--
-- * Aman dijalankan berulang kali (idempotent).
-- * TIDAK menyentuh tabel `conversations` dan `messages` yang sudah ada,
--   jadi chat 1-1 yang sedang dipakai user tidak terpengaruh.
-- * Jalankan SQL ini SEBELUM men-deploy kode frontend-nya.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

-- Data grup: nama, deskripsi, dan pesan terakhir (untuk preview di sidebar)
create table if not exists public.groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null
               check (char_length(btrim(name)) between 1 and 70),
  description  text not null default ''
               check (char_length(description) <= 300),
  created_by   uuid references auth.users (id) on delete set null,
  created_at   timestamptz not null default now(),
  last_message jsonb
);

-- Anggota grup. role: 'admin' (pembuat grup) atau 'member'
create table if not exists public.group_members (
  group_id  uuid not null references public.groups (id) on delete cascade,
  user_id   uuid not null references auth.users (id) on delete cascade,
  role      text not null default 'member'
            check (role in ('admin', 'member')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index if not exists group_members_user_id_idx
  on public.group_members (user_id);

-- Pesan grup (teks, atau foto dengan awalan __ALFATHCHAT_IMAGE__: seperti chat 1-1)
create table if not exists public.group_messages (
  id         uuid primary key default gen_random_uuid(),
  group_id   uuid not null references public.groups (id) on delete cascade,
  sender_id  uuid default auth.uid() references auth.users (id) on delete set null,
  content    text not null
             check (char_length(btrim(content)) > 0 and char_length(content) <= 5000),
  created_at timestamptz not null default now()
);

create index if not exists group_messages_group_id_created_at_idx
  on public.group_messages (group_id, created_at desc);


-- ---------------------------------------------------------------------
-- 2. FUNGSI BANTUAN (dipakai oleh RLS)
--    SECURITY DEFINER supaya pengecekan keanggotaan tidak memicu RLS
--    berulang (rekursi) pada tabel group_members.
-- ---------------------------------------------------------------------

create or replace function public.is_group_member(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = p_group_id
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_admin(p_group_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members
    where group_id = p_group_id
      and user_id = auth.uid()
      and role = 'admin'
  );
$$;

revoke all on function public.is_group_member(uuid) from public, anon;
revoke all on function public.is_group_admin(uuid)  from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_group_admin(uuid)  to authenticated;


-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
--    - Hanya anggota yang bisa melihat grup, daftar anggota, dan pesannya.
--    - Membuat grup / menambah anggota HANYA lewat fungsi create_group()
--      dan add_group_members() di bawah (tidak ada policy INSERT langsung).
--    - Mengirim pesan: harus anggota, dan sender_id harus diri sendiri.
-- ---------------------------------------------------------------------

alter table public.groups         enable row level security;
alter table public.group_members  enable row level security;
alter table public.group_messages enable row level security;

drop policy if exists "groups_select_members" on public.groups;
create policy "groups_select_members"
  on public.groups
  for select
  to authenticated
  using (public.is_group_member(id));

drop policy if exists "group_members_select_members" on public.group_members;
create policy "group_members_select_members"
  on public.group_members
  for select
  to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "group_messages_select_members" on public.group_messages;
create policy "group_messages_select_members"
  on public.group_messages
  for select
  to authenticated
  using (public.is_group_member(group_id));

drop policy if exists "group_messages_insert_members" on public.group_messages;
create policy "group_messages_insert_members"
  on public.group_messages
  for insert
  to authenticated
  with check (sender_id = auth.uid() and public.is_group_member(group_id));

-- Hak akses tabel: dikunci seminimal mungkin (lapisan kedua di atas RLS)
revoke all on public.groups, public.group_members, public.group_messages
  from anon, authenticated;
grant select on public.groups, public.group_members to authenticated;
grant select, insert on public.group_messages to authenticated;


-- ---------------------------------------------------------------------
-- 4. TRIGGER: perbarui groups.last_message tiap ada pesan baru
--    (untuk preview di sidebar). Berjalan sebagai SECURITY DEFINER karena
--    anggota biasa tidak punya hak UPDATE pada tabel groups.
-- ---------------------------------------------------------------------

create or replace function public.set_group_last_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.groups
     set last_message = to_jsonb(new)
   where id = new.group_id;
  return new;
end;
$$;

drop trigger if exists trg_group_messages_last_message on public.group_messages;
create trigger trg_group_messages_last_message
  after insert on public.group_messages
  for each row
  execute function public.set_group_last_message();


-- ---------------------------------------------------------------------
-- 5. RPC: BUAT GRUP
--    Membuat grup + menjadikan pembuatnya admin + menambah anggota
--    berdasarkan username, semuanya dalam satu transaksi.
--    Mengembalikan: { group_id, added: [...], not_found: [...] }
-- ---------------------------------------------------------------------

create or replace function public.create_group(
  p_name        text,
  p_description text   default '',
  p_usernames   text[] default '{}'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid         uuid := auth.uid();
  v_name        text := btrim(coalesce(p_name, ''));
  v_desc        text := btrim(coalesce(p_description, ''));
  v_my_username text;
  v_names       text[];
  v_group_id    uuid;
  v_added       text[] := '{}';
  v_matched     text[] := '{}';
  v_not_found   text[];
  r             record;
begin
  if v_uid is null then
    raise exception 'Kamu harus login dulu.' using errcode = '28000';
  end if;

  if char_length(v_name) < 1 or char_length(v_name) > 70 then
    raise exception 'Nama grup harus 1 sampai 70 karakter.' using errcode = '22023';
  end if;

  if char_length(v_desc) > 300 then
    raise exception 'Deskripsi grup maksimal 300 karakter.' using errcode = '22023';
  end if;

  -- Rapikan daftar username: buang spasi dan "@", huruf kecil, hilangkan duplikat
  select coalesce(array_agg(distinct n), '{}')
    into v_names
    from (
      select lower(regexp_replace(btrim(u), '^@+', '')) as n
        from unnest(coalesce(p_usernames, '{}')) as u
    ) s
   where n <> '';

  -- Username milik sendiri diabaikan (pembuat otomatis jadi admin)
  select lower(raw_user_meta_data ->> 'username')
    into v_my_username
    from auth.users
   where id = v_uid;

  v_names := array_remove(v_names, v_my_username);

  if coalesce(array_length(v_names, 1), 0) > 200 then
    raise exception 'Maksimal 200 anggota per grup.' using errcode = '22023';
  end if;

  insert into public.groups (name, description, created_by)
  values (v_name, v_desc, v_uid)
  returning id into v_group_id;

  insert into public.group_members (group_id, user_id, role)
  values (v_group_id, v_uid, 'admin');

  for r in
    select id, raw_user_meta_data ->> 'username' as username
      from auth.users
     where lower(raw_user_meta_data ->> 'username') = any (v_names)
  loop
    insert into public.group_members (group_id, user_id, role)
    values (v_group_id, r.id, 'member')
    on conflict do nothing;

    v_added   := array_append(v_added, r.username);
    v_matched := array_append(v_matched, lower(r.username));
  end loop;

  v_not_found := array(
    select n from unnest(v_names) as n where n <> all (v_matched)
  );

  return jsonb_build_object(
    'group_id',  v_group_id,
    'added',     to_jsonb(v_added),
    'not_found', to_jsonb(v_not_found)
  );
end;
$$;

revoke all on function public.create_group(text, text, text[]) from public, anon;
grant execute on function public.create_group(text, text, text[]) to authenticated;


-- ---------------------------------------------------------------------
-- 6. RPC: TAMBAH ANGGOTA (hanya admin grup)
--    Mengembalikan: { added: [...], already_members: [...], not_found: [...] }
-- ---------------------------------------------------------------------

create or replace function public.add_group_members(
  p_group_id  uuid,
  p_usernames text[]
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid       uuid := auth.uid();
  v_names     text[];
  v_count     int;
  v_added     text[] := '{}';
  v_already   text[] := '{}';
  v_matched   text[] := '{}';
  v_not_found text[];
  r           record;
begin
  if v_uid is null then
    raise exception 'Kamu harus login dulu.' using errcode = '28000';
  end if;

  if not public.is_group_admin(p_group_id) then
    raise exception 'Hanya admin grup yang bisa menambah anggota.' using errcode = '42501';
  end if;

  select coalesce(array_agg(distinct n), '{}')
    into v_names
    from (
      select lower(regexp_replace(btrim(u), '^@+', '')) as n
        from unnest(coalesce(p_usernames, '{}')) as u
    ) s
   where n <> '';

  if coalesce(array_length(v_names, 1), 0) = 0 then
    raise exception 'Isi minimal satu username.' using errcode = '22023';
  end if;

  select count(*) into v_count
    from public.group_members
   where group_id = p_group_id;

  if v_count + array_length(v_names, 1) > 200 then
    raise exception 'Maksimal 200 anggota per grup.' using errcode = '22023';
  end if;

  for r in
    select id, raw_user_meta_data ->> 'username' as username
      from auth.users
     where lower(raw_user_meta_data ->> 'username') = any (v_names)
  loop
    insert into public.group_members (group_id, user_id, role)
    values (p_group_id, r.id, 'member')
    on conflict do nothing;

    if found then
      v_added := array_append(v_added, r.username);
    else
      v_already := array_append(v_already, r.username);
    end if;

    v_matched := array_append(v_matched, lower(r.username));
  end loop;

  v_not_found := array(
    select n from unnest(v_names) as n where n <> all (v_matched)
  );

  return jsonb_build_object(
    'added',           to_jsonb(v_added),
    'already_members', to_jsonb(v_already),
    'not_found',       to_jsonb(v_not_found)
  );
end;
$$;

revoke all on function public.add_group_members(uuid, text[]) from public, anon;
grant execute on function public.add_group_members(uuid, text[]) to authenticated;


-- ---------------------------------------------------------------------
-- 7. REALTIME
--    Supaya pesan baru, anggota baru, dan preview pesan terakhir
--    muncul langsung tanpa refresh.
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array['groups', 'group_members', 'group_messages']
  loop
    if not exists (
      select 1
        from pg_publication_tables
       where pubname    = 'supabase_realtime'
         and schemaname = 'public'
         and tablename  = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end
$$;

-- Selesai. Cek hasilnya di Table Editor: harus ada tabel
-- groups, group_members, dan group_messages.
