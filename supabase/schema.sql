create table if not exists public.player_progress (
  user_id uuid primary key references auth.users (id) on delete cascade,
  progress jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.player_progress enable row level security;
drop policy if exists "Players can read their own progress" on public.player_progress;
create policy "Players can read their own progress"
  on public.player_progress for select
  to authenticated
  using (auth.uid() = user_id);
revoke insert, update, delete on public.player_progress from anon, authenticated;
grant select on public.player_progress to authenticated;

create table if not exists public.game_answer_keys (
  game_id text not null,
  answer_id text not null,
  answer_key text not null,
  primary key (game_id, answer_id)
);

revoke all on public.game_answer_keys from anon, authenticated;

insert into public.game_answer_keys (game_id, answer_id, answer_key) values
  ('quiz', 'q1', 'من المعرفة إلى الممارسة'),
  ('quiz', 'q2', 'فعل خير نافع كل يوم'),
  ('quiz', 'q3', '1931م'),
  ('quiz', 'q4', 'أغلقه وأبلّغ المسؤول إن كان معطلاً.'),
  ('quiz', 'q5', 'التحقق من مصدره'),
  ('scenario', 's1', 'أنظّم مع الجيران حملة آمنة للتنظيف والتوعية.'),
  ('scenario', 's2', 'أخصص وقتاً لمراجعة الدرس معه وأشجعه.'),
  ('scenario', 's3', 'أتحقق من مصدر موثوق قبل النشر.'),
  ('scenario', 's4', 'أبادر بالمساعدة بما أستطيع.'),
  ('matching', 'm1:0', 'العمل معاً لتحقيق هدف'),
  ('matching', 'm1:1', 'حفظ الحقوق وأداء المسؤولية'),
  ('matching', 'm1:2', 'التعامل بلطف ورحمة'),
  ('ordering', 'o1', 'تحديد الحاجة|التخطيط وتنسيق الفريق|غرس الأشجار|تنظيم الرعاية المستمرة'),
  ('ordering', 'o2', 'فهم الفكرة|اختيار سلوك عملي|تطبيقه في موقف يومي|مراجعته ومشاركة أثره'),
  ('true-false', 'tf1', 'صح'),
  ('true-false', 'tf2', 'خطأ'),
  ('true-false', 'tf3', 'خطأ'),
  ('memory', 'mem1:0', 'صدق'),
  ('memory', 'mem1:1', 'عطاء'),
  ('memory', 'mem1:2', 'تعاون')
on conflict (game_id, answer_id) do update set answer_key = excluded.answer_key;

drop function if exists public.save_player_preferences(text, boolean);

create or replace function public.save_player_preferences(
  p_display_name text,
  p_notifications_enabled boolean,
  p_profile jsonb default '{}'::jsonb
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_progress jsonb;
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if length(trim(coalesce(p_display_name, ''))) > 50 then raise exception 'Display name is too long'; end if;
  if nullif(p_profile ->> 'ageRange', '') is not null and p_profile ->> 'ageRange' not in ('13–17', '18–24', '25+') then
    raise exception 'Invalid age range';
  end if;
  if length(coalesce(p_profile ->> 'wilaya', '')) > 50 then raise exception 'Wilaya name is too long'; end if;
  if jsonb_typeof(coalesce(p_profile -> 'interests', '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid interests';
  end if;
  if jsonb_array_length(coalesce(p_profile -> 'interests', '[]'::jsonb)) > 5 then raise exception 'Invalid interests'; end if;
  if exists (
    select 1
    from jsonb_array_elements_text(coalesce(p_profile -> 'interests', '[]'::jsonb)) interest
    where interest not in ('القيم', 'الكشافة', 'القيادة', 'البيئة', 'ثقافة الجزائر')
  ) then raise exception 'Invalid interest'; end if;

  insert into public.player_progress (user_id, progress)
  values (
    v_user_id,
    jsonb_build_object(
      'displayName', coalesce(nullif(trim(p_display_name), ''), 'صديق مشكاة'),
      'xp', 0,
      'level', 1,
      'streak', 0,
      'lastActiveDate', '',
      'completedGames', 0,
      'badges', '[]'::jsonb,
      'completedMissions', '[]'::jsonb,
      'dailyPractices', '{}'::jsonb,
      'dailyCompletedOn', '',
      'onboardingComplete', true,
      'notificationsEnabled', coalesce(p_notifications_enabled, true)
    ) || jsonb_strip_nulls(jsonb_build_object(
      'ageRange', nullif(p_profile ->> 'ageRange', ''),
      'wilaya', nullif(trim(p_profile ->> 'wilaya'), ''),
      'interests', p_profile -> 'interests'
    ))
  )
  on conflict (user_id) do update
  set progress = jsonb_set(
    jsonb_set(
      player_progress.progress,
      '{displayName}',
      to_jsonb(coalesce(nullif(trim(p_display_name), ''), player_progress.progress ->> 'displayName', 'صديق مشكاة'))
    ),
    '{notificationsEnabled}',
    to_jsonb(coalesce(p_notifications_enabled, true))
  ) || jsonb_strip_nulls(jsonb_build_object(
    'ageRange', nullif(p_profile ->> 'ageRange', ''),
    'wilaya', nullif(trim(p_profile ->> 'wilaya'), ''),
    'interests', p_profile -> 'interests'
  )),
  updated_at = now()
  returning progress into v_progress;

  return jsonb_build_object('progress', v_progress);
end;
$$;

create or replace function public.basmat_level_for_xp(p_xp integer)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when p_xp < 200 then 1
    when p_xp < 450 then 2
    when p_xp < 800 then 3
    when p_xp < 1200 then 4
    when p_xp < 2000 then 5
    else 6
  end
$$;

create or replace function public.submit_game_score(
  p_game_id text,
  p_answers jsonb,
  p_duration_seconds integer,
  p_is_daily boolean default false
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_total integer;
  v_correct integer;
  v_xp integer;
  v_progress jsonb;
  v_today text := current_date::text;
  v_last_active text;
  v_streak integer;
  v_xp_total integer;
  v_games integer;
  v_badges text[];
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' then raise exception 'Answers must be an object'; end if;
  if p_duration_seconds < 0 or p_duration_seconds > 3600 then raise exception 'Invalid game duration'; end if;

  select count(*) into v_total from public.game_answer_keys where game_id = p_game_id;
  if v_total = 0 or jsonb_object_length(p_answers) <> v_total then raise exception 'Invalid answer set'; end if;

  select count(*) into v_correct
  from public.game_answer_keys k
  where k.game_id = p_game_id and p_answers ->> k.answer_id = k.answer_key;

  insert into public.player_progress (user_id, progress)
  values (
    v_user_id,
    jsonb_build_object(
      'displayName', 'صديق مشكاة',
      'xp', 0,
      'level', 1,
      'streak', 0,
      'lastActiveDate', '',
      'completedGames', 0,
      'badges', '[]'::jsonb,
      'completedMissions', '[]'::jsonb,
      'dailyPractices', '{}'::jsonb,
      'dailyCompletedOn', '',
      'onboardingComplete', true,
      'notificationsEnabled', true
    )
  )
  on conflict (user_id) do nothing;

  select progress into v_progress from public.player_progress where user_id = v_user_id for update;
  v_xp := round((v_correct::numeric / v_total) * 30)::integer + case when v_correct = v_total then 5 else 0 end;
  if coalesce(p_is_daily, false) and coalesce(v_progress ->> 'dailyCompletedOn', '') = v_today then
    v_xp := 0;
  end if;
  v_last_active := coalesce(v_progress ->> 'lastActiveDate', '');
  v_streak := coalesce((v_progress ->> 'streak')::integer, 0);
  if v_last_active <> v_today then
    v_streak := case when v_last_active = (current_date - 1)::text then v_streak + 1 else 1 end;
  end if;
  v_xp_total := coalesce((v_progress ->> 'xp')::integer, 0) + v_xp;
  v_games := coalesce((v_progress ->> 'completedGames')::integer, 0) + 1;
  select coalesce(array_agg(value), array[]::text[]) into v_badges
    from jsonb_array_elements_text(coalesce(v_progress -> 'badges', '[]'::jsonb));
  if v_xp_total >= 100 and not ('first-game' = any(v_badges)) then v_badges := array_append(v_badges, 'first-game'); end if;
  if v_xp_total >= 250 and not ('three-day-streak' = any(v_badges)) then v_badges := array_append(v_badges, 'three-day-streak'); end if;
  if v_xp_total >= 450 and not ('century' = any(v_badges)) then v_badges := array_append(v_badges, 'century'); end if;
  if v_xp_total >= 700 and not ('lantern-light' = any(v_badges)) then v_badges := array_append(v_badges, 'lantern-light'); end if;
  if v_xp_total >= 1000 and not ('impact-maker' = any(v_badges)) then v_badges := array_append(v_badges, 'impact-maker'); end if;
  if v_xp_total >= 1500 and not ('values-ambassador' = any(v_badges)) then v_badges := array_append(v_badges, 'values-ambassador'); end if;

  v_progress := jsonb_set(v_progress, '{xp}', to_jsonb(v_xp_total));
  v_progress := jsonb_set(v_progress, '{level}', to_jsonb(public.basmat_level_for_xp(v_xp_total)));
  v_progress := jsonb_set(v_progress, '{streak}', to_jsonb(v_streak));
  v_progress := jsonb_set(v_progress, '{lastActiveDate}', to_jsonb(v_today));
  v_progress := jsonb_set(v_progress, '{completedGames}', to_jsonb(v_games));
  v_progress := jsonb_set(v_progress, '{badges}', to_jsonb(v_badges));
  if coalesce(p_is_daily, false) and coalesce(v_progress ->> 'dailyCompletedOn', '') <> v_today then
    v_progress := jsonb_set(v_progress, '{dailyCompletedOn}', to_jsonb(v_today));
  end if;
  update public.player_progress set progress = v_progress, updated_at = now() where user_id = v_user_id;

  return jsonb_build_object('correct_count', v_correct, 'total_count', v_total, 'xp_earned', v_xp, 'progress', v_progress);
end;
$$;

create or replace function public.complete_mission(p_mission_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_reward integer := case p_mission_id when 'water' then 15 when 'kindness' then 15 when 'reading' then 20 else null end;
  v_progress jsonb;
  v_today text := current_date::text;
  v_last_active text;
  v_streak integer;
  v_xp integer;
  v_missions text[];
  v_badges text[];
begin
  if v_user_id is null then raise exception 'Authentication required'; end if;
  if v_reward is null then raise exception 'Unknown mission'; end if;
  insert into public.player_progress (user_id, progress)
  values (v_user_id, jsonb_build_object(
    'displayName', 'صديق مشكاة', 'xp', 0, 'level', 1, 'streak', 0,
    'lastActiveDate', '', 'completedGames', 0, 'badges', '[]'::jsonb,
    'completedMissions', '[]'::jsonb, 'dailyPractices', '{}'::jsonb, 'dailyCompletedOn', '',
    'onboardingComplete', true, 'notificationsEnabled', true
  ))
  on conflict (user_id) do nothing;
  select progress into v_progress from public.player_progress where user_id = v_user_id for update;
  select coalesce(array_agg(value), array[]::text[]) into v_missions
    from jsonb_array_elements_text(coalesce(v_progress -> 'completedMissions', '[]'::jsonb));
  if p_mission_id = any(v_missions) then return jsonb_build_object('progress', v_progress); end if;

  v_last_active := coalesce(v_progress ->> 'lastActiveDate', '');
  v_streak := coalesce((v_progress ->> 'streak')::integer, 0);
  if v_last_active <> v_today then
    v_streak := case when v_last_active = (current_date - 1)::text then v_streak + 1 else 1 end;
  end if;
  v_xp := coalesce((v_progress ->> 'xp')::integer, 0) + v_reward;
  v_missions := array_append(v_missions, p_mission_id);
  select coalesce(array_agg(value), array[]::text[]) into v_badges
    from jsonb_array_elements_text(coalesce(v_progress -> 'badges', '[]'::jsonb));
  if v_xp >= 100 and not ('first-game' = any(v_badges)) then v_badges := array_append(v_badges, 'first-game'); end if;
  if v_xp >= 250 and not ('three-day-streak' = any(v_badges)) then v_badges := array_append(v_badges, 'three-day-streak'); end if;
  if v_xp >= 450 and not ('century' = any(v_badges)) then v_badges := array_append(v_badges, 'century'); end if;
  if v_xp >= 700 and not ('lantern-light' = any(v_badges)) then v_badges := array_append(v_badges, 'lantern-light'); end if;
  if v_xp >= 1000 and not ('impact-maker' = any(v_badges)) then v_badges := array_append(v_badges, 'impact-maker'); end if;
  if v_xp >= 1500 and not ('values-ambassador' = any(v_badges)) then v_badges := array_append(v_badges, 'values-ambassador'); end if;

  v_progress := jsonb_set(v_progress, '{xp}', to_jsonb(v_xp));
  v_progress := jsonb_set(v_progress, '{level}', to_jsonb(public.basmat_level_for_xp(v_xp)));
  v_progress := jsonb_set(v_progress, '{streak}', to_jsonb(v_streak));
  v_progress := jsonb_set(v_progress, '{lastActiveDate}', to_jsonb(v_today));
  v_progress := jsonb_set(v_progress, '{completedMissions}', to_jsonb(v_missions));
  v_progress := jsonb_set(v_progress, '{badges}', to_jsonb(v_badges));
  update public.player_progress set progress = v_progress, updated_at = now() where user_id = v_user_id;
  return jsonb_build_object('progress', v_progress);
end;
$$;

create or replace function public.complete_daily_practice(
  p_task_id text,
  p_reflection text default ''
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_reward integer := case p_task_id
    when 'path' then 30
    when 'family' then 25
    when 'knowledge' then 20
    when 'kindness' then 15
    when 'share' then 20
    when 'resources' then 20
    else null
  end;
  v_requires_reflection boolean := p_task_id in ('path', 'knowledge', 'share');
  v_today text := current_date::text;
  v_progress jsonb;
  v_tasks jsonb;
  v_last_active text;
  v_streak integer;
  v_xp integer;
  v_badges text[];
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if v_reward is null then raise exception 'Unknown daily practice'; end if;
  if length(trim(coalesce(p_reflection, ''))) > 280 then raise exception 'Reflection is too long'; end if;
  if v_requires_reflection and length(trim(coalesce(p_reflection, ''))) < 3 then
    raise exception 'A short reflection is required';
  end if;

  insert into public.player_progress (user_id, progress)
  values (v_user_id, jsonb_build_object(
    'displayName', 'صديق مشكاة', 'xp', 0, 'level', 1, 'streak', 0,
    'lastActiveDate', '', 'completedGames', 0, 'badges', '[]'::jsonb,
    'completedMissions', '[]'::jsonb, 'dailyPractices', '{}'::jsonb,
    'dailyCompletedOn', '', 'onboardingComplete', true, 'notificationsEnabled', true
  ))
  on conflict (user_id) do nothing;
  select progress into v_progress from public.player_progress where user_id = v_user_id for update;
  v_tasks := coalesce(v_progress -> 'dailyPractices', '{}'::jsonb);
  if v_tasks -> p_task_id ->> 'date' = v_today then
    return jsonb_build_object('progress', v_progress);
  end if;

  v_last_active := coalesce(v_progress ->> 'lastActiveDate', '');
  v_streak := coalesce((v_progress ->> 'streak')::integer, 0);
  if v_last_active <> v_today then
    v_streak := case when v_last_active = (current_date - 1)::text then v_streak + 1 else 1 end;
  end if;
  v_xp := coalesce((v_progress ->> 'xp')::integer, 0) + v_reward;
  v_progress := jsonb_set(
    v_progress,
    array['dailyPractices', p_task_id],
    jsonb_build_object('date', v_today, 'reflection', trim(coalesce(p_reflection, ''))),
    true
  );
  v_progress := jsonb_set(v_progress, '{xp}', to_jsonb(v_xp));
  v_progress := jsonb_set(v_progress, '{level}', to_jsonb(public.basmat_level_for_xp(v_xp)));
  v_progress := jsonb_set(v_progress, '{streak}', to_jsonb(v_streak));
  v_progress := jsonb_set(v_progress, '{lastActiveDate}', to_jsonb(v_today));
  select coalesce(array_agg(value), array[]::text[]) into v_badges
    from jsonb_array_elements_text(coalesce(v_progress -> 'badges', '[]'::jsonb));
  if v_xp >= 100 and not ('first-game' = any(v_badges)) then v_badges := array_append(v_badges, 'first-game'); end if;
  if v_xp >= 250 and not ('three-day-streak' = any(v_badges)) then v_badges := array_append(v_badges, 'three-day-streak'); end if;
  if v_xp >= 450 and not ('century' = any(v_badges)) then v_badges := array_append(v_badges, 'century'); end if;
  if v_xp >= 700 and not ('lantern-light' = any(v_badges)) then v_badges := array_append(v_badges, 'lantern-light'); end if;
  if v_xp >= 1000 and not ('impact-maker' = any(v_badges)) then v_badges := array_append(v_badges, 'impact-maker'); end if;
  if v_xp >= 1500 and not ('values-ambassador' = any(v_badges)) then v_badges := array_append(v_badges, 'values-ambassador'); end if;
  v_progress := jsonb_set(v_progress, '{badges}', to_jsonb(v_badges));
  update public.player_progress set progress = v_progress, updated_at = now() where user_id = v_user_id;
  return jsonb_build_object('progress', v_progress);
end;
$$;

revoke all on function public.save_player_preferences(text, boolean, jsonb) from public;
revoke all on function public.submit_game_score(text, jsonb, integer, boolean) from public;
revoke all on function public.complete_mission(text) from public;
revoke all on function public.complete_daily_practice(text, text) from public;
grant execute on function public.save_player_preferences(text, boolean, jsonb) to authenticated;
grant execute on function public.submit_game_score(text, jsonb, integer, boolean) to authenticated;
grant execute on function public.complete_mission(text) to authenticated;
grant execute on function public.complete_daily_practice(text, text) to authenticated;
