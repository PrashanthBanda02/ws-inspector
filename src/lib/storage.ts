import { get, set } from 'idb-keyval';
import type { WsMessage } from '../types';

const KEY = 'ws-inspector:messages';

/** Load persisted messages from a previous session. */
export async function loadMessages(): Promise<WsMessage[]> {
  try {
    const stored = await get<WsMessage[]>(KEY);
    return Array.isArray(stored) ? stored : [];
  } catch {
    return [];
  }
}

/** Persist the current buffer (called throttled from the app). */
export async function saveMessages(messages: WsMessage[]): Promise<void> {
  try {
    await set(KEY, messages);
  } catch {
    /* storage full / unavailable — non-fatal for a debug tool */
  }
}
