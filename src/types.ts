/** A connection/channel name — arbitrary, user-configurable. */
export type ConnName = string;

export type ConnStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'disconnected'
  | 'error';

/** A configurable STOMP channel: a SockJS endpoint + the topic to subscribe. */
export interface Channel {
  /** Stable id (for list keys / edits). */
  id: string;
  /** Display name + badge source. */
  name: string;
  /** SockJS endpoint path, e.g. /ws/terminal (must be proxied → start with /ws). */
  wsPath: string;
  /** STOMP topic to subscribe, e.g. /topic/terminal. */
  topic: string;
  /** Whether to open this channel on Connect. */
  enabled: boolean;
}

/** Everything the user can configure from the UI (persisted to localStorage). */
export interface AppConfig {
  /** Backend base URL the dev server proxies to, e.g. http://localhost:8081. */
  backendUrl: string;
  channels: Channel[];
  /** Message types pre-listed in the filter dropdown. */
  knownTypes: string[];
}

/** One captured STOMP message. */
export interface WsMessage {
  /** Monotonic local id (also insertion order). */
  id: number;
  /** Receive timestamp (epoch ms). */
  ts: number;
  /** Channel name it arrived on. */
  connection: ConnName;
  /** parsed.type, or '(unparsed)' when the body is not JSON / has no type. */
  type: string;
  /** data.laserSide when present — surfaced for LASER_STATUS rows. */
  side?: string;
  /** Original STOMP frame body. */
  raw: string;
  /** Parsed JSON body, or null when the body could not be parsed. */
  parsed: unknown;
}

/** Live per-message-type feed stats for the health panel. */
export interface TypeStat {
  type: string;
  connection: ConnName;
  /** Lifetime count received. */
  count: number;
  /** Messages received in the last 1s window. */
  rate: number;
  /** Epoch ms of the most recent message of this type. */
  lastTs: number;
}

export interface Filters {
  /** Which connections to show. */
  connections: Set<ConnName>;
  /** Selected message types; empty set = show all. */
  types: Set<string>;
  /** Free-text search over the raw body. */
  search: string;
}
