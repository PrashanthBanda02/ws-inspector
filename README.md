# WS Inspector

A standalone SockJS + STOMP inspector. Connect to any backend that broadcasts
STOMP-over-SockJS, then watch, filter, search, diff and monitor the live
WebSocket feed while debugging.

Many backends don't expose a raw WebSocket (SockJS + STOMP are framing layers on
top), so generic tools like "Simple WebSocket Client" can't connect. This tool
wraps SockJS + STOMP and is fully configurable from the UI — nothing is
hardcoded to a specific backend.

## Quick start

```bash
npm install
npm run dev          # http://localhost:3000
```

Then, in the UI:

1. **⚙ Settings → Backend URL** — enter the backend base URL (e.g.
   `http://localhost:8081`) and **Apply**. This is proxied at runtime — no
   restart needed.
2. **Settings → Channels** — tick the channels to open. `Terminal` (`/ws/terminal`)
   and `EMS` (`/ws/ems`) are listed by default; add your own with a name, WS path
   (`/ws/...`) and topic (`/topic/...`).
3. **Log in** from the top bar (the backend authenticates the WS handshake with a
   session cookie; the tool establishes its own via `POST /api/login`).
4. **Connect.**

All settings persist in `localStorage`, so subsequent runs are ready to go.
An optional `VITE_BI_API_URL` in `.env` only sets the _initial_ proxy target
shown in Settings — the UI value takes over once set.

## Features

- **Any backend, any channels** — set the URL and channel list from the UI.
- **Capture everything** — every message is recorded, including unknown/new types
  (shown in amber). New types appear automatically; no code change needed. You
  can also pre-add a type in the filter dropdown to select it before it arrives.
- **Filter** by channel and message type; **search** free-text over the payload.
- **Inspect** any message as color-highlighted JSON, with copy.
- **Diff** — pin one message, select another, and see field-level changes.
- **Feed health** — per-channel and per-type count, rate (msgs/s) and last-seen
  age with a stale warning; keeps monitoring even while paused.
- **History** — messages persist to IndexedDB (ring buffer) and restore on reload.
  Pause, Clear, Export-to-JSON.

## Debugging the tool itself

Connection logging is quiet by default. To trace the SockJS/STOMP lifecycle in
the browser console:

```js
localStorage.setItem("ws-inspector:debug", "1"); // then reload
```

For dev-server proxy tracing, start with `VITE_PROXY_DEBUG=1 npm run dev`.
Warnings and errors are always logged regardless.

## How it connects

The browser connects to the local dev server (same-origin), which proxies `/api`
and `/ws` to the configured backend. Same-origin proxying is what lets the tool
carry its session cookie on the WS handshake. The proxy target is changed at
runtime via a small dev-server endpoint (`/__config`) that the Settings panel
drives.

## Deploying as a Chrome extension (later)

The app is a plain Vite/React SPA. To ship as an MV3 extension, replace the dev
proxy with direct connections to the configured backend URL and add
`host_permissions` for that origin (which also carries the browser's existing
cookie, removing the in-app login step). The connection/filter/search/diff/health
layers are reusable as-is.
