/**
 * Connection-layer logger. Verbose output (per-frame, transport lifecycle) is
 * off by default; enable it from the browser console with
 * `localStorage.setItem('ws-inspector:debug', '1')` then reload. Warnings and
 * errors are always logged.
 */
const DEBUG = (() => {
  try {
    return localStorage.getItem('ws-inspector:debug') === '1';
  } catch {
    return false;
  }
})();

export const debugEnabled = DEBUG;

export function debug(tag: string, ...args: unknown[]): void {
  if (DEBUG) console.log(`%c[${tag}]`, 'color:#3b82f6;font-weight:600', ...args);
}

export function warn(tag: string, ...args: unknown[]): void {
  console.warn(`[${tag}]`, ...args);
}

export function error(tag: string, ...args: unknown[]): void {
  console.error(`[${tag}]`, ...args);
}
