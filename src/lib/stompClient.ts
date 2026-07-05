import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { debug, debugEnabled, error, warn } from './logger';
import type { ConnName, ConnStatus } from '../types';

export interface RawIncoming {
  connection: ConnName;
  body: string;
}

/** Minimal channel shape the manager needs to open a connection. */
export interface ChannelSpec {
  name: string;
  wsPath: string;
  topic: string;
}

export interface StompManagerCallbacks {
  onMessage: (msg: RawIncoming) => void;
  onStatus: (name: ConnName, status: ConnStatus) => void;
}

/**
 * Opens one SockJS+STOMP client per channel and forwards every received frame.
 * Uses websocket-only transport with a 5s reconnect delay.
 */
export class StompManager {
  private clients: Client[] = [];
  private cancelled = false;

  constructor(private readonly cb: StompManagerCallbacks) {}

  start(channels: ChannelSpec[]): void {
    this.stop();
    this.cancelled = false;

    channels.forEach(({ name, wsPath, topic }) => {
      const tag = `WS:${name}`;
      this.cb.onStatus(name, 'connecting');
      debug(tag, `connecting → ${wsPath} (topic ${topic})`);

      const client = new Client({
        webSocketFactory: () =>
          new SockJS(wsPath, null, { transports: ['websocket'] }),
        reconnectDelay: 5000,
        connectionTimeout: 10000,
        debug: debugEnabled ? (msg) => debug(tag, msg) : () => {},
        onConnect: () => {
          if (this.cancelled) {
            void client.deactivate();
            return;
          }
          this.cb.onStatus(name, 'connected');
          client.subscribe(topic, (message) => {
            if (this.cancelled) return;
            this.cb.onMessage({ connection: name, body: message.body });
          });
          debug(tag, `connected, subscribed to ${topic}`);
        },
        onWebSocketClose: (evt) => {
          warn(tag, 'websocket closed', {
            code: evt?.code,
            reason: evt?.reason,
          });
          if (!this.cancelled) this.cb.onStatus(name, 'disconnected');
        },
        onWebSocketError: (evt) => {
          error(tag, 'websocket error', evt);
          if (!this.cancelled) this.cb.onStatus(name, 'error');
        },
        onStompError: (frame) => {
          error(tag, 'stomp error', {
            message: frame.headers['message'],
            body: frame.body,
          });
          if (!this.cancelled) this.cb.onStatus(name, 'error');
        },
      });

      client.activate();
      this.clients.push(client);
    });
  }

  stop(): void {
    this.cancelled = true;
    this.clients.forEach((c) => {
      try {
        void c.deactivate();
      } catch {
        /* deactivation best-effort */
      }
    });
    this.clients = [];
  }
}
