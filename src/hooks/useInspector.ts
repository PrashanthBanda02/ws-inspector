import { useCallback, useEffect, useRef, useState } from 'react';
import { StompManager, type RawIncoming } from '../lib/stompClient';
import { loadMessages, saveMessages } from '../lib/storage';
import { MAX_MESSAGES } from '../constants';
import type { Channel, ConnName, ConnStatus, TypeStat, WsMessage } from '../types';

interface StatEntry extends TypeStat {
  /** Snapshot of count at the last rate sample, to derive per-second rate. */
  prevCount: number;
}

function parseIncoming(raw: RawIncoming, id: number): WsMessage {
  let parsed: unknown = null;
  let type = '(unparsed)';
  let side: string | undefined;
  try {
    parsed = JSON.parse(raw.body);
    const obj = parsed as { type?: unknown; data?: { laserSide?: unknown } };
    if (typeof obj?.type === 'string') type = obj.type;
    if (typeof obj?.data?.laserSide === 'string') side = obj.data.laserSide;
  } catch {
    /* keep raw body only */
  }
  return { id, ts: Date.now(), connection: raw.connection, type, side, raw: raw.body, parsed };
}

export interface InspectorState {
  messages: WsMessage[];
  statuses: Record<ConnName, ConnStatus>;
  connected: boolean;
  paused: boolean;
  seenTypes: string[];
  totalReceived: number;
  stats: TypeStat[];
  connLastTs: Record<ConnName, number | null>;
  connect: (channels: Channel[]) => void;
  disconnect: () => void;
  setPaused: (p: boolean) => void;
  clear: () => void;
}

export function useInspector(): InspectorState {
  const [messages, setMessages] = useState<WsMessage[]>([]);
  const [statuses, setStatuses] = useState<Record<ConnName, ConnStatus>>({});
  const [connected, setConnected] = useState(false);
  const [paused, setPausedState] = useState(false);
  const [totalReceived, setTotalReceived] = useState(0);

  const idRef = useRef(0);
  const bufferRef = useRef<WsMessage[]>([]);
  const pausedRef = useRef(false);
  const dirtyRef = useRef(false);
  const seenTypesRef = useRef<Set<string>>(new Set());
  const managerRef = useRef<StompManager | null>(null);
  const [seenTypes, setSeenTypes] = useState<string[]>([]);

  const statsRef = useRef<Map<string, StatEntry>>(new Map());
  const connLastTsRef = useRef<Record<ConnName, number | null>>({});
  const [stats, setStats] = useState<TypeStat[]>([]);
  const [connLastTs, setConnLastTs] = useState<Record<ConnName, number | null>>(
    {}
  );

  // Restore persisted messages on first mount.
  useEffect(() => {
    loadMessages().then((stored) => {
      if (!stored.length) return;
      idRef.current = stored[stored.length - 1].id + 1;
      stored.forEach((m) => seenTypesRef.current.add(m.type));
      setSeenTypes([...seenTypesRef.current].sort());
      setMessages(stored);
    });
  }, []);

  // Lazily create the STOMP manager (buffers incoming; flushed on an interval).
  const getManager = useCallback((): StompManager => {
    if (managerRef.current) return managerRef.current;
    managerRef.current = new StompManager({
      onStatus: (name, status) =>
        setStatuses((prev) => ({ ...prev, [name]: status })),
      onMessage: (raw) => {
        setTotalReceived((n) => n + 1);
        const msg = parseIncoming(raw, idRef.current++);

        // Feed stats update even while paused, so health monitoring continues.
        const entry = statsRef.current.get(msg.type);
        if (entry) {
          entry.count++;
          entry.lastTs = msg.ts;
          entry.connection = raw.connection;
        } else {
          statsRef.current.set(msg.type, {
            type: msg.type,
            connection: raw.connection,
            count: 1,
            rate: 0,
            lastTs: msg.ts,
            prevCount: 0,
          });
        }
        connLastTsRef.current[raw.connection] = msg.ts;

        if (pausedRef.current) return;
        bufferRef.current.push(msg);
      },
    });
    return managerRef.current;
  }, []);

  // Flush buffered messages into state ~4x/sec to batch renders under load.
  useEffect(() => {
    const flush = setInterval(() => {
      if (!bufferRef.current.length) return;
      const incoming = bufferRef.current;
      bufferRef.current = [];
      let grew = false;
      incoming.forEach((m) => {
        if (!seenTypesRef.current.has(m.type)) {
          seenTypesRef.current.add(m.type);
          grew = true;
        }
      });
      if (grew) setSeenTypes([...seenTypesRef.current].sort());
      dirtyRef.current = true;
      setMessages((prev) => {
        const next = prev.concat(incoming);
        return next.length > MAX_MESSAGES ? next.slice(next.length - MAX_MESSAGES) : next;
      });
    }, 250);
    return () => clearInterval(flush);
  }, []);

  // Persist the buffer at most once every 2s when it has changed.
  useEffect(() => {
    const save = setInterval(() => {
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      setMessages((cur) => {
        void saveMessages(cur);
        return cur;
      });
    }, 2000);
    return () => clearInterval(save);
  }, []);

  // Sample per-type rate (msgs in the last second) and publish stats ~1x/sec.
  useEffect(() => {
    const tick = setInterval(() => {
      const arr: TypeStat[] = [];
      statsRef.current.forEach((e) => {
        e.rate = e.count - e.prevCount;
        e.prevCount = e.count;
        arr.push({
          type: e.type,
          connection: e.connection,
          count: e.count,
          rate: e.rate,
          lastTs: e.lastTs,
        });
      });
      arr.sort((a, b) => b.count - a.count);
      setStats(arr);
      setConnLastTs({ ...connLastTsRef.current });
    }, 1000);
    return () => clearInterval(tick);
  }, []);

  const connect = useCallback(
    (channels: Channel[]) => {
      const enabled = channels.filter((c) => c.enabled);
      if (!enabled.length) return;
      getManager().start(
        enabled.map((c) => ({ name: c.name, wsPath: c.wsPath, topic: c.topic }))
      );
      setConnected(true);
    },
    [getManager]
  );

  const disconnect = useCallback(() => {
    managerRef.current?.stop();
    setConnected(false);
    setStatuses({});
  }, []);

  const setPaused = useCallback((p: boolean) => {
    pausedRef.current = p;
    setPausedState(p);
  }, []);

  const clear = useCallback(() => {
    bufferRef.current = [];
    setMessages([]);
    dirtyRef.current = true;
    void saveMessages([]);
  }, []);

  useEffect(() => () => managerRef.current?.stop(), []);

  return {
    messages,
    statuses,
    connected,
    paused,
    seenTypes,
    totalReceived,
    stats,
    connLastTs,
    connect,
    disconnect,
    setPaused,
    clear,
  };
}
