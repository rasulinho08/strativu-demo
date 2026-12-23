/**
 * New Year look of the home page. It switches itself on and off by date, every year:
 * 10 December to 15 January. Outside those dates none of the winter code is downloaded.
 *
 * Preview at any time: add ?winter=on (or ?winter=off) to the address.
 */
const START = { month: 11, day: 10 }; // months count from 0: 11 = December
const END = { month: 0, day: 15 };

export function isWinter(now = new Date()): boolean {
  const q = new URLSearchParams(window.location.search).get("winter");
  if (q === "on") return true;
  if (q === "off") return false;
  const m = now.getMonth();
  const d = now.getDate();
  return (m === START.month && d >= START.day) || (m === END.month && d <= END.day);
}

/** The two years on the counter: December 2026 and January 2027 both give 2026 → 2027. */
export function yearPair(now = new Date()): [number, number] {
  const y = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  return [y, y + 1];
}
