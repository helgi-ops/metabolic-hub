-- Ferðaæfing: smiðurinn notar nú uppsetningar Metabolic (Base Strength,
-- On The Min, Density, Duplus, Timed Rest-Pause) auk Wave, Base Burn og
-- Endurance. Víkkar leyfileg gildi á home_workouts.format. Engin gögn breytast.
alter table public.home_workouts drop constraint if exists home_workouts_format_check;
alter table public.home_workouts add constraint home_workouts_format_check
  check (format in ('wave', 'base_burn', 'base_strength', 'on_the_min', 'density', 'duplus', 'timed', 'endurance'));
