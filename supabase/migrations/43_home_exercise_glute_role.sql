-- Ferðaæfing: nýtt hlutverk 'glute' fyrir rassæfingar með mini teygju
-- (Clamshell, Fire Hydrant o.fl. úr Point & Train). Notað í upphitun og í
-- core-sæti þegar mini teygja er til. Víkkar leyfileg gildi; engin gögn breytast.
alter table public.home_exercises drop constraint if exists home_exercises_role_check;
alter table public.home_exercises add constraint home_exercises_role_check
  check (role in ('power_lower', 'power_upper', 'squat', 'lunge', 'hinge', 'push_h', 'push_v',
                  'pull_h', 'pull_v', 'core', 'cardio', 'glute'));
