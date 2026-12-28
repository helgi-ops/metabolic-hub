-- Heimaæfing og ferðaæfing, áfangi 1. Samþykkt af Helga 28.12.2026.
-- Verklýsing: docs/heimaaefing-lysing.md, kafli 5. Þar heitir þetta "migration 36",
-- en 35–39 eru frátekin (35 member_of_month á annarri grein, 36 exercise_videos
-- keyrt beint, 37–39 í main), svo þetta er 40.
--
-- Heimaæfing: iðkandi staðfestir búnað og fær æfingu úr yfirförnum banka.
-- Myndir eru aldrei vistaðar; equipment_scans telur aðeins greiningar.

-- 1. Æfingabanki heimaæfinga (sér banki; structures/weekly_plans haldast lokuð).
create table public.home_exercises (
  id uuid primary key default gen_random_uuid(),
  -- Sama heiti og í dagbókinni (weights_json-lykill → exercise_bests).
  name text not null unique,
  video_id uuid references public.exercise_videos(id) on delete set null,
  role text not null check (role in
    ('power_lower','power_upper','squat','lunge','hinge','push_h','push_v',
     'pull_h','pull_v','core','cardio')),
  levels public.mb_level[] not null check (cardinality(levels) > 0),
  -- Einn kostur þarf að passa að fullu, líka fjöldi:
  --   [{"kettlebell":1},{"dumbbell":1}]  ·  án búnaðar: [{}]
  equipment_options jsonb not null
    check (jsonb_typeof(equipment_options) = 'array'
           and jsonb_array_length(equipment_options) > 0),
  needs_load boolean not null default false,
  per_side boolean not null default false,
  noisy boolean not null default false,
  cue text,
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index home_exercises_video_idx on public.home_exercises (video_id);
create index home_exercises_role_idx on public.home_exercises (role) where approved;

-- 2. Vistaðir staðir ("Heima", "Sumarbústaður") með staðfestum búnaði.
-- Ferðastaðir þarf ekki að vista: æfing getur notað staðfestan lista beint.
create table public.home_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 40),
  equipment jsonb not null check (jsonb_typeof(equipment) = 'array'),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

-- 3. Hver búin til æfing (heima eða á ferðinni), nákvæmlega eins og notandinn sá hana.
create table public.home_workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  level public.mb_level not null,
  format text not null check (format in ('wave','base_burn','endurance')),
  -- Heima eða á ferðinni (hótel, hótelræktin, sumarbústaður). Stýrir sjálfgefnum
  -- stillingum (t.d. Hljóðlátt á hóteli) og gerir kleift að sjá notkun á ferðalögum.
  place text not null default 'home' check (place in ('home','travel')),
  equipment jsonb not null check (jsonb_typeof(equipment) = 'array'),
  workout jsonb not null check (jsonb_typeof(workout) = 'object'),
  -- Ein skráning í dagbók á hverja heimaæfingu.
  log_id uuid unique references public.workout_logs(id) on delete set null,
  created_at timestamptz not null default now()
);
create index home_workouts_user_idx on public.home_workouts (user_id, created_at desc);

-- 4. Talning myndgreininga (dagleg hámörk). Engin mynd, ekkert svar geymt.
create table public.equipment_scans (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index equipment_scans_user_idx on public.equipment_scans (user_id, created_at desc);

-- updated_at (endurnýtir fallið sem er þegar til)
create trigger home_exercises_set_updated_at before update on public.home_exercises
  for each row execute function public.set_updated_at();
create trigger home_locations_set_updated_at before update on public.home_locations
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------- RLS
alter table public.home_exercises  enable row level security;
alter table public.home_locations  enable row level security;
alter table public.home_workouts   enable row level security;
alter table public.equipment_scans enable row level security;

revoke all on public.home_exercises, public.home_locations,
              public.home_workouts, public.equipment_scans from anon;

-- home_exercises: virkir notendur (iðkendur, þjálfarar, admin, allir með
-- status='active') lesa samþykktar línur; admin les og skrifar allt.
create policy home_exercises_read on public.home_exercises
  for select to authenticated
  using ((approved and public.is_active_member()) or public.is_admin());
create policy home_exercises_admin_write on public.home_exercises
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- home_locations: aðeins eigin línur; ný lína krefst virkrar aðildar.
create policy home_locations_select on public.home_locations
  for select to authenticated using (user_id = auth.uid());
create policy home_locations_insert on public.home_locations
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_member());
create policy home_locations_update on public.home_locations
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy home_locations_delete on public.home_locations
  for delete to authenticated using (user_id = auth.uid());

-- home_workouts: aðeins eigin línur; ný lína krefst virkrar aðildar.
-- Update þarf til að setja log_id eftir skráningu.
create policy home_workouts_select on public.home_workouts
  for select to authenticated using (user_id = auth.uid());
create policy home_workouts_insert on public.home_workouts
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_member());
create policy home_workouts_update on public.home_workouts
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy home_workouts_delete on public.home_workouts
  for delete to authenticated using (user_id = auth.uid());

-- equipment_scans: bæta við og lesa eigin línur; hvorki breyta né eyða
-- (annars mætti hreinsa dagskvótann).
create policy equipment_scans_select on public.equipment_scans
  for select to authenticated using (user_id = auth.uid());
create policy equipment_scans_insert on public.equipment_scans
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_active_member());
revoke update, delete on public.equipment_scans from authenticated;
