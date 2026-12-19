// MB1 = Stig 1 in the coach course ("Æfingaval fyrir Hópþjálfun – Stig 1").
// These movements only belong in MB2/MB3 (Stig 2–3), so a warning is shown
// when they turn up in an MB1 workout — usually via text a coach typed or
// copied into a week. MB push press throw and JG/TRX pull-ups are Stig 1 and
// deliberately not flagged.
const MB1_BLOCKED: [label: string, re: RegExp][] = [
  ["Burpees", /burpee/i],
  ["Kassahopp / box jump", /kassahopp|box ?jumps?/i],
  ["Snatch", /snatch/i],
  ["Clean / jerk", /\bclean\b|\bjerk\b/i],
  ["Push press", /(?<!MB )push ?press/i],
  ["High pull", /high ?pull/i],
  ["Renegade row", /renegade/i],
  ["Sumo deadlift", /sumo/i],
  ["Thruster", /thruster/i],
  // "2 KB"/"2 DB" mid-line = two implements (a leading "2 KB …" is just item no. 2).
  ["2 KB / 2 DB", /(\S\s+|\()2 ?x? ?(kb|db|lóð)(?![a-zA-Z])/i],
  ["Stöng / barbell", /barbell|\bBB\b|trap ?bar|stöng/i],
  ["Bekkpressa", /bekkpress|bench ?press/i],
  ["Inverted row", /inverted/i],
  ["Upphífingar", /(?<!(JG|TRX) )(pull ?-?ups?|chin ?-?ups?|upphífing)/i],
  ["Frog thrust", /frog ?thrust/i],
  ["Kick through", /kick ?through/i],
];

/** Labels of MB2/MB3-only movements found in an MB1 workout text. */
export function mb1Violations(text: string | null | undefined): string[] {
  if (!text) return [];
  return MB1_BLOCKED.filter(([, re]) => re.test(text)).map(([label]) => label);
}

export function mb1WarningText(found: string[]): string {
  return `Á ekki heima í MB1: ${found.join(", ")}`;
}
