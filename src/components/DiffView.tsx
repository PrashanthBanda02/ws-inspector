import { useMemo, useState } from 'react';
import type { WsMessage } from '../types';

type Flat = Record<string, string>;

/** Flatten an object into dotted/bracketed leaf paths → stringified values. */
function flatten(value: unknown, prefix = '', out: Flat = {}): Flat {
  if (value === null || typeof value !== 'object') {
    out[prefix || '(root)'] = JSON.stringify(value);
    return out;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) out[prefix] = '[]';
    else value.forEach((v, i) => flatten(v, `${prefix}[${i}]`, out));
  } else {
    const keys = Object.keys(value as Record<string, unknown>);
    if (keys.length === 0) out[prefix] = '{}';
    else
      keys.forEach((k) =>
        flatten((value as Record<string, unknown>)[k], prefix ? `${prefix}.${k}` : k, out)
      );
  }
  return out;
}

type Kind = 'added' | 'removed' | 'changed' | 'same';
interface Row {
  path: string;
  kind: Kind;
  a?: string;
  b?: string;
}

interface Props {
  a: WsMessage;
  b: WsMessage;
}

export function DiffView({ a, b }: Props) {
  const [showSame, setShowSame] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const fa = flatten(a.parsed);
    const fb = flatten(b.parsed);
    const paths = [...new Set([...Object.keys(fa), ...Object.keys(fb)])].sort();
    return paths.map((path) => {
      const inA = path in fa;
      const inB = path in fb;
      if (inA && !inB) return { path, kind: 'removed', a: fa[path] };
      if (!inA && inB) return { path, kind: 'added', b: fb[path] };
      if (fa[path] !== fb[path])
        return { path, kind: 'changed', a: fa[path], b: fb[path] };
      return { path, kind: 'same', a: fa[path], b: fb[path] };
    });
  }, [a, b]);

  const changes = rows.filter((r) => r.kind !== 'same');
  const shown = showSame ? rows : changes;

  return (
    <div className="diff">
      <div className="diff__bar">
        <span className="diff__legend">
          <span className="diff__badge diff__badge--a">A #{a.id}</span> {a.type}
          {'  ⇄  '}
          <span className="diff__badge diff__badge--b">B #{b.id}</span> {b.type}
        </span>
        <label className="chk">
          <input
            type="checkbox"
            checked={showSame}
            onChange={(e) => setShowSame(e.target.checked)}
          />
          show unchanged
        </label>
      </div>

      {changes.length === 0 && (
        <div className="diff__none">No field differences.</div>
      )}

      <div className="diff__body">
        {shown.map((r) => (
          <div key={r.path} className={`diff__row diff__row--${r.kind}`}>
            <span className="diff__sign">
              {r.kind === 'added' ? '+' : r.kind === 'removed' ? '−' : r.kind === 'changed' ? '~' : ' '}
            </span>
            <span className="diff__path">{r.path}</span>
            <span className="diff__val">
              {r.kind === 'changed' ? (
                <>
                  <span className="diff__old">{r.a}</span>
                  <span className="diff__arrow"> → </span>
                  <span className="diff__new">{r.b}</span>
                </>
              ) : r.kind === 'added' ? (
                <span className="diff__new">{r.b}</span>
              ) : r.kind === 'removed' ? (
                <span className="diff__old">{r.a}</span>
              ) : (
                <span className="diff__same-val">{r.a}</span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
