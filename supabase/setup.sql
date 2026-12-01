-- =====================================================================
-- 별사이 (BYEOLSAI) — Supabase 설정
-- Supabase 대시보드 → SQL Editor → New query → 이 파일 전체 붙여넣기 → Run
-- 여러 번 실행해도 괜찮아요 (이미 있는 것은 건너뛰거나 다시 만들어요).
--
-- 원칙
--  - 모든 테이블은 기본 거부(RLS) 후 필요한 것만 허용
--  - 메시지·프로필·신고·운영자 조치는 서버 함수(RPC)로만 쓰기 → 보낸 사람 사칭 불가
--  - 이메일·전화번호·실명·신앙 여부 같은 정보는 저장하지 않음
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- 테이블 ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 12),
  avatar_id text not null check (avatar_id in ('avatar-01','avatar-02','avatar-03','avatar-04','avatar-05','avatar-06','avatar-07','avatar-08','avatar-09','avatar-10','avatar-11')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 아바타가 늘어나면 여기 목록만 고치고 이 파일을 다시 실행하면 돼요 (이미 만든 프로젝트에도 적용)
alter table public.profiles drop constraint if exists profiles_avatar_id_check;
alter table public.profiles add constraint profiles_avatar_id_check
  check (avatar_id in ('avatar-01','avatar-02','avatar-03','avatar-04','avatar-05','avatar-06','avatar-07','avatar-08','avatar-09','avatar-10','avatar-11'));

create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room text not null check (room ~ '^(anbang|madang|sanchaek)$' or room ~ '^b:[0-9a-f-]{36}:(anbang|madang|sanchaek)$'), -- 모두의 공간 또는 별채(b:<별채 id>:<공간>)
  author_id uuid references auth.users (id) on delete set null,
  author_nickname text not null,
  author_avatar text not null,
  body text not null check (char_length(body) between 1 and 120),
  client_request_id uuid not null,
  created_at timestamptz not null default now(),
  hidden_at timestamptz,
  unique (author_id, client_request_id)
);
create index if not exists messages_room_created on public.messages (room, created_at desc);
create index if not exists messages_author_created on public.messages (author_id, created_at desc);

create table if not exists public.blocks (
  blocker_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  blocked_id uuid not null,
  blocked_nickname text check (char_length(blocked_nickname) <= 12),
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid,
  reported_id uuid not null,
  reported_nickname text,
  message_id uuid,
  message_body text,
  category text not null check (category in ('harassment','abuse','privacy','spam','coercion','other')),
  detail text check (char_length(detail) <= 300),
  status text not null default 'open' check (status in ('open','resolved')),
  resolution text,
  resolved_by uuid,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists reports_status_created on public.reports (status, created_at desc);

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  target_id uuid not null,
  moderator_id uuid not null,
  report_id uuid,
  action text not null,
  reason text,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists moderation_target on public.moderation_actions (target_id, expires_at);

-- 공간이 늘거나 별채가 생기면 여기만 고쳐 다시 실행 (이미 만든 프로젝트에도 적용)
alter table public.messages drop constraint if exists messages_room_check;
alter table public.messages add constraint messages_room_check check (room ~ '^(anbang|madang|sanchaek)$' or room ~ '^b:[0-9a-f-]{36}:(anbang|madang|sanchaek)$');

-- ---------- 별채: 코드를 아는 사람끼리만 함께하는 집 ----------
create table if not exists public.byeolchae (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 20),
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  owner_id uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  last_active_at timestamptz not null default now(),
  closed_at timestamptz
);
create table if not exists public.byeolchae_members (
  byeolchae_id uuid not null references public.byeolchae (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (byeolchae_id, user_id)
);
create index if not exists byeolchae_members_user on public.byeolchae_members (user_id);
-- 코드를 틀린 기록 (아무 코드나 넣어 보는 것을 막기 위해)
create table if not exists public.byeolchae_attempts (
  user_id uuid not null,
  at timestamptz not null default now()
);
create index if not exists byeolchae_attempts_user on public.byeolchae_attempts (user_id, at);
alter table public.byeolchae enable row level security;
alter table public.byeolchae_members enable row level security;
alter table public.byeolchae_attempts enable row level security;
revoke all on public.byeolchae, public.byeolchae_members, public.byeolchae_attempts from anon, authenticated;

-- 이 공간에 들어갈 수 있나? 모두의 공간은 누구나, 별채는 그 별채 식구만 (닫힌 별채는 아무도)
create or replace function public.can_access_room(p_room text) returns boolean
language sql stable security definer set search_path = public as $$
  select case
    when p_room ~ '^(anbang|madang|sanchaek)$' then true
    when p_room ~ '^b:[0-9a-f-]{36}:(anbang|madang|sanchaek)$' then exists (
      select 1 from public.byeolchae_members m join public.byeolchae b on b.id = m.byeolchae_id
      where b.id = split_part(p_room, ':', 2)::uuid and m.user_id = auth.uid() and b.closed_at is null)
    else false
  end;
$$;

-- ---------- 접근 제어 (기본 거부) ----------
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_actions enable row level security;

drop policy if exists "profiles: 내 것만 보기" on public.profiles;
create policy "profiles: 내 것만 보기" on public.profiles for select to authenticated using (id = auth.uid());

-- 메시지: 로그인한 사람만, 숨김 처리 안 된 최근 7일 것만 읽기. 쓰기는 send_message 함수로만.
drop policy if exists "messages: 최근 것 읽기" on public.messages;
create policy "messages: 최근 것 읽기" on public.messages for select to authenticated
  using (hidden_at is null and created_at > now() - interval '7 days' and public.can_access_room(room));

-- 차단: 내 목록만 보고, 더하고, 지우기
drop policy if exists "blocks: 내 목록 보기" on public.blocks;
drop policy if exists "blocks: 추가" on public.blocks;
drop policy if exists "blocks: 고치기" on public.blocks;
drop policy if exists "blocks: 지우기" on public.blocks;
create policy "blocks: 내 목록 보기" on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy "blocks: 추가" on public.blocks for insert to authenticated with check (blocker_id = auth.uid());
create policy "blocks: 고치기" on public.blocks for update to authenticated using (blocker_id = auth.uid()) with check (blocker_id = auth.uid());
create policy "blocks: 지우기" on public.blocks for delete to authenticated using (blocker_id = auth.uid());
-- reports / admins / moderation_actions / profiles 쓰기: 정책 없음 = 직접 접근 불가 (함수로만)

-- (프로젝트를 만들 때 "Grant API access to new tables automatically"가 켜져 있어도 안전하도록 먼저 모두 거둬들임)
revoke all on public.profiles, public.admins, public.messages, public.blocks, public.reports, public.moderation_actions from anon, authenticated;
grant select on public.messages, public.profiles to authenticated;
grant select, insert, update, delete on public.blocks to authenticated;

-- ---------- 도우미 ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.chat_restricted_until(p_user uuid) returns timestamptz
language sql stable security definer set search_path = public as $$
  select max(expires_at) from public.moderation_actions
  where target_id = p_user and action like 'restrict%' and expires_at > now();
$$;

-- 화면(validate.js)과 같은 규칙
create or replace function public.clean_text(p text) returns text
language sql immutable as $$
  select btrim(regexp_replace(regexp_replace(coalesce(p, ''), '[\u0001-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]', '', 'g'), '\s+', ' ', 'g'));
$$;

-- ---------- 서버 함수 ----------
create or replace function public.upsert_profile(p_nickname text, p_avatar text) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_nick text := public.clean_text(p_nickname);
  v_low text := lower(replace(v_nick, ' ', ''));
  v_row public.profiles;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if char_length(v_nick) not between 2 and 12 or v_nick ~ '[<>{}\\/@#]'
     or v_low ~ '(운영자|관리자|admin|시발|씨발|병신|좆|섹스)' then
    raise exception 'INVALID_NICKNAME';
  end if;
  if p_avatar not in ('avatar-01','avatar-02','avatar-03','avatar-04','avatar-05','avatar-06','avatar-07','avatar-08','avatar-09','avatar-10','avatar-11') then
    raise exception 'INVALID_INPUT';
  end if;
  insert into public.profiles (id, nickname, avatar_id) values (v_uid, v_nick, p_avatar)
  on conflict (id) do update set nickname = excluded.nickname, avatar_id = excluded.avatar_id, updated_at = now()
  returning * into v_row;
  return v_row;
end $$;

create or replace function public.send_message(p_room text, p_body text, p_request_id uuid) returns public.messages
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_body text := public.clean_text(p_body);
  v_prof public.profiles;
  v_row public.messages;
  v_last text;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  select * into v_prof from public.profiles where id = v_uid;
  if not found then raise exception 'UNAUTHENTICATED'; end if;
  if not public.can_access_room(p_room) or p_request_id is null or char_length(v_body) not between 1 and 120 then
    raise exception 'INVALID_INPUT';
  end if;
  if public.chat_restricted_until(v_uid) is not null then raise exception 'CHAT_RESTRICTED'; end if;

  -- 같은 요청을 다시 보내도 한 번만
  select * into v_row from public.messages where author_id = v_uid and client_request_id = p_request_id;
  if found then return v_row; end if;

  -- 10초에 5개까지
  if (select count(*) from public.messages where author_id = v_uid and created_at > now() - interval '10 seconds') >= 5 then
    raise exception 'RATE_LIMITED';
  end if;
  -- 같은 말 연달아 금지 (30초)
  select body into v_last from public.messages where author_id = v_uid and created_at > now() - interval '30 seconds'
    order by created_at desc limit 1;
  if v_last = v_body then raise exception 'DUPLICATE'; end if;

  if p_room like 'b:%' then -- 별채가 쓰이고 있다고 표시 (30일 정리 기준)
    update public.byeolchae set last_active_at = now()
    where id = split_part(p_room, ':', 2)::uuid and last_active_at < now() - interval '1 hour';
  end if;
  insert into public.messages (room, author_id, author_nickname, author_avatar, body, client_request_id)
  values (p_room, v_uid, v_prof.nickname, v_prof.avatar_id, v_body, p_request_id)
  returning * into v_row;
  return v_row;
end $$;

create or replace function public.submit_report(p_target uuid, p_message uuid, p_category text, p_detail text) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_body text;
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if p_target is null or p_target = v_uid or p_category not in ('harassment','abuse','privacy','spam','coercion','other') then
    raise exception 'INVALID_INPUT';
  end if;
  if (select count(*) from public.reports where reporter_id = v_uid and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'RATE_LIMITED';
  end if;
  if p_message is not null then
    select body into v_body from public.messages where id = p_message and author_id = p_target;
  end if;
  insert into public.reports (reporter_id, reported_id, reported_nickname, message_id, message_body, category, detail)
  values (v_uid, p_target, (select nickname from public.profiles where id = p_target),
          case when v_body is null then null else p_message end, v_body, p_category, left(public.clean_text(p_detail), 300))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.my_status() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('is_admin', public.is_admin(), 'chat_restricted_until', public.chat_restricted_until(auth.uid()));
$$;

-- 내 정보 지우기: 프로필·차단·메시지 삭제 (신고된 메시지는 검토를 위해 익명으로 남김), 익명 계정 삭제
create or replace function public.delete_my_data(p_confirm text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if p_confirm is distinct from '삭제합니다' then raise exception 'INVALID_INPUT'; end if;
  update public.messages set author_nickname = '(떠난 이웃)', author_id = null
    where author_id = v_uid and id in (select message_id from public.reports where message_id is not null);
  delete from public.messages where author_id = v_uid;
  delete from public.blocks where blocker_id = v_uid;
  delete from public.byeolchae_members where user_id = v_uid;
  delete from public.byeolchae_attempts where user_id = v_uid;
  update public.reports set reporter_id = null where reporter_id = v_uid;
  delete from public.profiles where id = v_uid;
  delete from auth.users where id = v_uid;
end $$;

-- ---------- 운영자 ----------
create or replace function public.admin_list_reports(p_status text default 'open') returns setof public.reports
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return query select * from public.reports where status = p_status order by created_at desc limit 200;
end $$;

create or replace function public.admin_act(p_report uuid, p_action text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_rep public.reports;
  v_exp timestamptz;
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  select * into v_rep from public.reports where id = p_report for update;
  if not found then raise exception 'INVALID_INPUT'; end if;
  if p_action = 'hide_message' then
    update public.messages set hidden_at = now() where id = v_rep.message_id;
  elsif p_action = 'restrict_24h' then v_exp := now() + interval '24 hours';
  elsif p_action = 'restrict_7d' then v_exp := now() + interval '7 days';
  elsif p_action <> 'dismiss' then raise exception 'INVALID_INPUT';
  end if;
  insert into public.moderation_actions (target_id, moderator_id, report_id, action, reason, expires_at)
  values (v_rep.reported_id, v_uid, p_report, p_action, left(coalesce(p_reason, ''), 300), v_exp);
  update public.reports set status = 'resolved', resolution = p_action || coalesce(' — ' || nullif(p_reason, ''), ''),
    resolved_by = v_uid, resolved_at = now() where id = p_report;
end $$;

-- ---------- 보관 기간 정리 (메시지 7일, 처리된 신고 30일) ----------
create or replace function public.purge_old_data() returns void
language sql security definer set search_path = public as $$
  delete from public.messages m where m.created_at < now() - interval '7 days'
    and not exists (select 1 from public.reports r where r.message_id = m.id and (r.status = 'open' or r.created_at > now() - interval '30 days'));
  delete from public.reports where status = 'resolved' and resolved_at < now() - interval '30 days';
  -- 닫은 별채, 30일 동안 아무도 오지 않은 별채 정리
  delete from public.byeolchae where closed_at < now() - interval '1 day' or last_active_at < now() - interval '30 days';
  delete from public.byeolchae_attempts where at < now() - interval '1 day';
$$;

-- ---------- 별채 서버 함수 ----------
create or replace function public.byeolchae_clean_name(p text) returns text
language plpgsql immutable as $$
declare v text := public.clean_text(p);
begin
  if char_length(v) not between 2 and 20 or v ~ '[<>{}\\/@#]'
     or lower(replace(v, ' ', '')) ~ '(운영자|관리자|admin|시발|씨발|병신|좆|섹스)' then
    raise exception 'INVALID_NAME';
  end if;
  return v;
end $$;

-- 헷갈리는 글자(0·O·1·I) 없이 6자리
create or replace function public.byeolchae_new_code() returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  h text; c text; i int;
begin
  loop
    h := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    c := '';
    for i in 0..5 loop
      c := c || substr(abc, 1 + (('x' || substr(h, i * 4 + 1, 4))::bit(16)::int % 32), 1);
    end loop;
    exit when not exists (select 1 from public.byeolchae where code = c);
  end loop;
  return c;
end $$;

create or replace function public.byeolchae_info(b public.byeolchae) returns json
language sql stable as $$
  select json_build_object('id', b.id, 'name', b.name, 'code', b.code, 'is_owner', b.owner_id = auth.uid());
$$;

create or replace function public.create_byeolchae(p_name text) returns json
language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v public.byeolchae;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid) then raise exception 'UNAUTHENTICATED'; end if;
  if (select count(*) from public.byeolchae where owner_id = v_uid and closed_at is null) >= 5 then raise exception 'BYEOLCHAE_LIMIT'; end if;
  insert into public.byeolchae (name, code, owner_id) values (public.byeolchae_clean_name(p_name), public.byeolchae_new_code(), v_uid)
  returning * into v;
  insert into public.byeolchae_members (byeolchae_id, user_id) values (v.id, v_uid);
  return public.byeolchae_info(v);
end $$;

-- 코드로 들어가기. 틀린 기록이 남도록 오류 대신 {error} 로 돌려줘요.
create or replace function public.join_byeolchae(p_code text) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v public.byeolchae;
begin
  if v_uid is null or not exists (select 1 from public.profiles where id = v_uid) then raise exception 'UNAUTHENTICATED'; end if;
  if (select count(*) from public.byeolchae_attempts where user_id = v_uid and at > now() - interval '10 minutes') >= 10 then
    return json_build_object('error', 'RATE_LIMITED');
  end if;
  select * into v from public.byeolchae
    where code = right(v_code, 6) and closed_at is null and last_active_at > now() - interval '30 days';
  if not found then
    insert into public.byeolchae_attempts (user_id) values (v_uid);
    return json_build_object('error', 'NOT_FOUND');
  end if;
  insert into public.byeolchae_members (byeolchae_id, user_id) values (v.id, v_uid) on conflict do nothing;
  update public.byeolchae set last_active_at = now() where id = v.id;
  return public.byeolchae_info(v);
end $$;

-- 이미 식구인 별채로 다시 들어가기
create or replace function public.enter_byeolchae(p_id uuid) returns json
language plpgsql security definer set search_path = public as $$
declare v public.byeolchae;
begin
  select b.* into v from public.byeolchae b join public.byeolchae_members m on m.byeolchae_id = b.id
    where b.id = p_id and m.user_id = auth.uid() and b.closed_at is null;
  if not found then raise exception 'NOT_FOUND'; end if;
  update public.byeolchae set last_active_at = now() where id = v.id;
  return public.byeolchae_info(v);
end $$;

create or replace function public.my_byeolchae() returns json
language sql stable security definer set search_path = public as $$
  select coalesce(json_agg(json_build_object('id', b.id, 'name', b.name, 'is_owner', b.owner_id = auth.uid()) order by b.last_active_at desc), '[]'::json)
  from public.byeolchae b join public.byeolchae_members m on m.byeolchae_id = b.id
  where m.user_id = auth.uid() and b.closed_at is null and b.last_active_at > now() - interval '30 days';
$$;

create or replace function public.leave_byeolchae(p_id uuid) returns void
language sql security definer set search_path = public as $$
  delete from public.byeolchae_members where byeolchae_id = p_id and user_id = auth.uid();
$$;

-- 방장만: 이름 바꾸기 / 코드 바꾸기(이전 초대 링크는 더 이상 안 돼요) / 닫기
create or replace function public.byeolchae_owned(p_id uuid) returns public.byeolchae
language plpgsql security definer set search_path = public as $$
declare v public.byeolchae;
begin
  select * into v from public.byeolchae where id = p_id and closed_at is null for update;
  if not found or v.owner_id is distinct from auth.uid() then raise exception 'FORBIDDEN'; end if;
  return v;
end $$;

create or replace function public.rename_byeolchae(p_id uuid, p_name text) returns json
language plpgsql security definer set search_path = public as $$
declare v public.byeolchae := public.byeolchae_owned(p_id);
begin
  update public.byeolchae set name = public.byeolchae_clean_name(p_name) where id = v.id returning * into v;
  return public.byeolchae_info(v);
end $$;

create or replace function public.rotate_byeolchae_code(p_id uuid) returns json
language plpgsql security definer set search_path = public as $$
declare v public.byeolchae := public.byeolchae_owned(p_id);
begin
  update public.byeolchae set code = public.byeolchae_new_code() where id = v.id returning * into v;
  return public.byeolchae_info(v);
end $$;

create or replace function public.close_byeolchae(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v public.byeolchae := public.byeolchae_owned(p_id);
begin
  update public.byeolchae set closed_at = now() where id = v.id;
end $$;

-- 함수 실행 권한: 로그인한 사람만
revoke all on function public.upsert_profile(text, text), public.send_message(text, text, uuid), public.submit_report(uuid, uuid, text, text),
  public.my_status(), public.delete_my_data(text), public.admin_list_reports(text), public.admin_act(uuid, text, text),
  public.purge_old_data(), public.is_admin(), public.chat_restricted_until(uuid),
  public.can_access_room(text), public.byeolchae_clean_name(text), public.byeolchae_new_code(), public.byeolchae_info(public.byeolchae),
  public.create_byeolchae(text), public.join_byeolchae(text), public.enter_byeolchae(uuid), public.my_byeolchae(),
  public.leave_byeolchae(uuid), public.byeolchae_owned(uuid), public.rename_byeolchae(uuid, text), public.rotate_byeolchae_code(uuid),
  public.close_byeolchae(uuid) from public, anon;
grant execute on function public.upsert_profile(text, text), public.send_message(text, text, uuid), public.submit_report(uuid, uuid, text, text),
  public.my_status(), public.delete_my_data(text), public.admin_list_reports(text), public.admin_act(uuid, text, text),
  public.is_admin(), public.chat_restricted_until(uuid) to authenticated;
grant execute on function public.can_access_room(text), public.create_byeolchae(text), public.join_byeolchae(text), public.enter_byeolchae(uuid),
  public.my_byeolchae(), public.leave_byeolchae(uuid), public.rename_byeolchae(uuid, text), public.rotate_byeolchae_code(uuid),
  public.close_byeolchae(uuid), public.byeolchae_info(public.byeolchae) to authenticated;

-- ---------- 실시간 ----------
-- 새 메시지를 실시간으로 받기 (위의 읽기 정책이 그대로 적용돼요)
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

-- 공간 채널: 모두의 공간(room:anbang 등)은 로그인한 사람, 별채(room:b:<id>:<공간>)는 그 별채 식구만.
-- 채팅 제한된 사람은 감정 표현·위치도 보낼 수 없어요.
drop policy if exists "byeolsai: 공간 채널 받기" on realtime.messages;
drop policy if exists "byeolsai: 공간 채널 보내기" on realtime.messages;
create policy "byeolsai: 공간 채널 받기" on realtime.messages for select to authenticated
  using (realtime.topic() like 'room:%' and public.can_access_room(substr(realtime.topic(), 6)));
create policy "byeolsai: 공간 채널 보내기" on realtime.messages for insert to authenticated
  with check (realtime.topic() like 'room:%' and public.can_access_room(substr(realtime.topic(), 6)) and public.chat_restricted_until(auth.uid()) is null);

-- 매일 새벽 정리 (pg_cron 확장이 켜져 있을 때만. 없으면 건너뛰어요)
do $$ begin
  perform cron.schedule('byeolsai-purge', '17 4 * * *', 'select public.purge_old_data()');
exception when others then raise notice 'pg_cron이 없어 자동 정리를 건너뛰었어요. Database → Extensions 에서 pg_cron을 켜고 이 파일을 다시 실행하세요.';
end $$;

-- ---------- 운영자 등록 ----------
-- 앱의 "나의 별" 화면 아래에 보이는 "내 고유번호"를 넣어 실행하세요.
-- insert into public.admins (user_id, note) values ('여기에-고유번호', '운영자 이름');
