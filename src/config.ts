import type { AppConfig, Channel } from './types';

/** Default channels — pre-listed so the user just toggles what they need. */
export const DEFAULT_CHANNELS: Channel[] = [
  { id: 'terminal', name: 'Terminal', wsPath: '/ws/terminal', topic: '/topic/terminal', enabled: true },
  { id: 'ems', name: 'EMS', wsPath: '/ws/ems', topic: '/topic/ems', enabled: true },
];

/** Default message types pre-listed in the filter dropdown (editable in UI). */
export const DEFAULT_KNOWN_TYPES: string[] = [
  'TERMINAL_DATA',
  'LASER_STATUS',
  'HOOK_RELEASE_STATUS',
  'HOOK_RELEASE_OPERATION_STATUS',
  'KEY_STATION_STATUS',
  'ALARM_DATA',
  'HOOK_LOAD',
  'DISPLAY_BOARD_CURRENT_STATUS',
  'SMART_HOOK_BOARD_ACTION_RESPONSE',
  'DISPLAY_BOARD_ACTION_RESPONSE',
  'DEVICE_HEALTH',
  'LICENSE_STATUS',
  'USER_SESSION_STATUS',
  'EMS_VISIBILITY_DATA',
  'EMS_PTU_DATA',
  'EMS_PRECIPITATION_DATA',
  'EMS_RADIATION_DATA',
  'EMS_LIGHTNING_DATA',
  'EMS_WIND_DATA',
  'EMS_CURRENT_DATA',
  'EMS_WAVE_TIDE_DATA',
];

const CONFIG_KEY = 'ws-inspector:config';

/** Bump when the persisted config shape changes; add a case in migrate(). */
const CONFIG_VERSION = 1;

type PersistedConfig = AppConfig & { version: number };

const DEFAULT_CONFIG: AppConfig = {
  backendUrl: '',
  channels: DEFAULT_CHANNELS,
  knownTypes: DEFAULT_KNOWN_TYPES,
};

/** Coerce any persisted/older shape into the current config, filling gaps with defaults. */
function migrate(raw: Partial<PersistedConfig>): AppConfig {
  return {
    backendUrl: typeof raw.backendUrl === 'string' ? raw.backendUrl : '',
    channels:
      Array.isArray(raw.channels) && raw.channels.length
        ? raw.channels
        : DEFAULT_CHANNELS,
    knownTypes: Array.isArray(raw.knownTypes) ? raw.knownTypes : DEFAULT_KNOWN_TYPES,
  };
}

/** Load persisted config, migrating older versions and falling back to defaults. */
export function loadConfig(): AppConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_CONFIG;
    return migrate(JSON.parse(raw) as Partial<PersistedConfig>);
  } catch {
    return DEFAULT_CONFIG;
  }
}

export function saveConfig(cfg: AppConfig): void {
  try {
    const persisted: PersistedConfig = { version: CONFIG_VERSION, ...cfg };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(persisted));
  } catch {
    /* storage unavailable — non-fatal */
  }
}

/** Read the dev server's current proxy target. */
export async function getServerTarget(): Promise<string> {
  const res = await fetch('/__config');
  const data = (await res.json()) as { target: string };
  return data.target;
}

/** Point the dev server's proxy at a new backend URL; returns the applied value. */
export async function setServerTarget(target: string): Promise<string> {
  const res = await fetch('/__config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target }),
  });
  const data = (await res.json()) as { target: string };
  return data.target;
}
