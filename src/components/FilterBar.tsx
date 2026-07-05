import { useState } from 'react';
import { colorForChannel } from '../constants';
import type { Channel, ConnName, Filters } from '../types';

interface Props {
  filters: Filters;
  onChange: (f: Filters) => void;
  channels: Channel[];
  allTypes: string[];
  onAddType: (t: string) => void;
  counts: { shown: number; total: number; received: number };
  paused: boolean;
  onTogglePause: () => void;
  onClear: () => void;
  onExport: () => void;
  showHealth: boolean;
  onToggleHealth: () => void;
  onOpenSettings: () => void;
}

export function FilterBar({
  filters,
  onChange,
  channels,
  allTypes,
  onAddType,
  counts,
  paused,
  onTogglePause,
  onClear,
  onExport,
  showHealth,
  onToggleHealth,
  onOpenSettings,
}: Props) {
  const [typesOpen, setTypesOpen] = useState(false);
  const [newType, setNewType] = useState('');

  const toggleConn = (name: ConnName) => {
    const next = new Set(filters.connections);
    next.has(name) ? next.delete(name) : next.add(name);
    onChange({ ...filters, connections: next });
  };

  const toggleType = (t: string) => {
    // Empty set means "all"; materialize it before excluding one.
    const next =
      filters.types.size === 0 ? new Set(allTypes) : new Set(filters.types);
    next.has(t) ? next.delete(t) : next.add(t);
    onChange({ ...filters, types: next });
  };

  const addType = () => {
    const t = newType.trim();
    if (t) onAddType(t);
    setNewType('');
  };

  const typeLabel =
    filters.types.size === 0 ? 'All types' : `${filters.types.size} type(s)`;

  const enabledChannels = channels.filter((c) => c.enabled);

  return (
    <div className="filterbar">
      <div className="filterbar__group">
        {enabledChannels.map((c) => (
          <label key={c.id} className="chk">
            <input
              type="checkbox"
              checked={filters.connections.has(c.name)}
              onChange={() => toggleConn(c.name)}
            />
            <span className="dot" style={{ background: colorForChannel(c.name) }} />
            {c.name}
          </label>
        ))}
      </div>

      <div className="filterbar__group filterbar__types">
        <button className="btn btn--ghost" onClick={() => setTypesOpen((o) => !o)}>
          {typeLabel} ▾
        </button>
        {typesOpen && (
          <div className="popover">
            <div className="popover__actions">
              <button
                className="link"
                onClick={() => onChange({ ...filters, types: new Set() })}
              >
                Select all
              </button>
              <span className="popover__hint">tick to filter</span>
            </div>
            <div className="popover__add">
              <input
                className="input input--sm"
                placeholder="add message type…"
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addType()}
              />
              <button className="link" onClick={addType}>
                + add
              </button>
            </div>
            <div className="popover__list">
              {allTypes.map((t) => (
                <label key={t} className="chk chk--row">
                  <input
                    type="checkbox"
                    checked={filters.types.size === 0 || filters.types.has(t)}
                    onChange={() => toggleType(t)}
                  />
                  {t}
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      <input
        className="input input--search"
        placeholder="search payload…"
        value={filters.search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
      />

      <div className="filterbar__spacer" />

      <span className="counts">
        {counts.shown}/{counts.total} shown · {counts.received} rcvd
      </span>
      <button
        className={`btn btn--ghost ${showHealth ? 'btn--active' : ''}`}
        onClick={onToggleHealth}
      >
        Health
      </button>
      <button className="btn btn--ghost" onClick={onTogglePause}>
        {paused ? 'Resume' : 'Pause'}
      </button>
      <button className="btn btn--ghost" onClick={onExport}>
        Export
      </button>
      <button className="btn btn--ghost" onClick={onClear}>
        Clear
      </button>
      <button className="btn btn--ghost" onClick={onOpenSettings}>
        ⚙ Settings
      </button>
    </div>
  );
}
