// Ferðaæfing: hver hefur aðgang. Þjálfarar og admin alltaf; iðkendur í
// prófunarhópi (profiles.can_use_travel, migration 41) ef aðildin er virk.
// Smiðurinn (generate.ts) veit ekkert af þessu; athugunin er aðeins hér og í
// server actions, svo opna megi þetta öðrum síðar án endurskrifta.

export type TravelAccessProfile = {
  role?: string | null;
  status?: string | null;
  can_use_travel?: boolean | null;
} | null;

export function canUseTravel(p: TravelAccessProfile): boolean {
  if (!p) return false;
  if (p.role === "admin" || p.role === "coach") return true;
  return p.role === "student" && p.status === "active" && p.can_use_travel === true;
}
