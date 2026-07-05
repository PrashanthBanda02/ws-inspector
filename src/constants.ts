/** Max messages retained in memory / persisted (ring buffer). */
export const MAX_MESSAGES = 5000;

const FIXED_COLORS: Record<string, string> = {
  Terminal: '#3b82f6',
  EMS: '#14b8a6',
};

/** Deterministic badge/tick color for a channel name. */
export function colorForChannel(name: string): string {
  if (FIXED_COLORS[name]) return FIXED_COLORS[name];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return `hsl(${h % 360} 60% 55%)`;
}
