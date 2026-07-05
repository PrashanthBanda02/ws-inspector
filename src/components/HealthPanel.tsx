import { useEffect, useState } from 'react';
import { colorForChannel } from '../constants';
import type { Channel, ConnName, ConnStatus, TypeStat } from '../types';

/** A type is flagged stale if nothing has arrived for this long. */
const STALE_MS = 10_000;

function formatAge(ts: number | null, now: number): string {
  if (!ts) return '—';
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  if (s < 1) return 'now';
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  return `${Math.floor(s / 3600)}h`;
}

interface Props {
  channels: Channel[];
  stats: TypeStat[];
  connLastTs: Record<ConnName, number | null>;
  statuses: Record<ConnName, ConnStatus>;
  onClose: () => void;
}

export function HealthPanel({ channels, stats, connLastTs, statuses, onClose }: Props) {
  const [now, setNow] = useState(() => Date.now());

  // Tick so "last seen" ages advance without new messages.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  return (
    <aside className="health">
      <div className="health__head">
        <strong>Feed health</strong>
        <button className="btn btn--ghost" onClick={onClose}>
          ✕
        </button>
      </div>

      <div className="health__conns">
        {channels.filter((c) => c.enabled).map(({ id, name }) => {
          const age = connLastTs[name] ?? null;
          const stale = age !== null && now - age > STALE_MS;
          return (
            <div key={id} className="health__conn">
              <span className={`dot dot--${statuses[name] ?? 'idle'}`} />
              <span className="health__conn-name">{name}</span>
              <span className={`health__age ${stale ? 'health__age--stale' : ''}`}>
                {formatAge(age, now)}
              </span>
            </div>
          );
        })}
      </div>

      <table className="health__table">
        <thead>
          <tr>
            <th>Type</th>
            <th className="num">count</th>
            <th className="num">rate</th>
            <th className="num">last</th>
          </tr>
        </thead>
        <tbody>
          {stats.length === 0 ? (
            <tr>
              <td colSpan={4} className="health__empty">
                No messages yet.
              </td>
            </tr>
          ) : (
            stats.map((s) => {
              const stale = now - s.lastTs > STALE_MS;
              return (
                <tr key={s.type} className={stale ? 'health__row--stale' : ''}>
                  <td className="health__type">
                    <span
                      className="tick"
                      style={{ background: colorForChannel(s.connection) }}
                    />
                    {s.type}
                  </td>
                  <td className="num">{s.count.toLocaleString()}</td>
                  <td className={`num ${s.rate > 0 ? 'health__rate--live' : ''}`}>
                    {s.rate > 0 ? `${s.rate}/s` : '·'}
                  </td>
                  <td className="num">
                    {formatAge(s.lastTs, now)}
                    {stale ? <span className="health__warn"> ⚠</span> : null}
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </aside>
  );
}
