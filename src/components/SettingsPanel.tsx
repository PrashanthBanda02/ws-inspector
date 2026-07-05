import { useEffect, useState } from 'react';
import { setServerTarget } from '../config';
import { colorForChannel } from '../constants';
import type { AppConfig, Channel } from '../types';

interface Props {
  config: AppConfig;
  onChange: (c: AppConfig) => void;
  onClose: () => void;
}

let nextId = 1;

export function SettingsPanel({ config, onChange, onClose }: Props) {
  const [url, setUrl] = useState(config.backendUrl);
  const [applied, setApplied] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Channel>({
    id: '',
    name: '',
    wsPath: '/ws/',
    topic: '/topic/',
    enabled: true,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const saveUrl = async () => {
    setSaving(true);
    try {
      const eff = await setServerTarget(url);
      setApplied(eff);
      onChange({ ...config, backendUrl: eff });
    } catch {
      setApplied('failed to reach dev server');
    } finally {
      setSaving(false);
    }
  };

  const patchChannel = (id: string, patch: Partial<Channel>) =>
    onChange({
      ...config,
      channels: config.channels.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });

  const removeChannel = (id: string) =>
    onChange({ ...config, channels: config.channels.filter((c) => c.id !== id) });

  const addChannel = () => {
    if (!draft.name.trim() || !draft.wsPath.trim() || !draft.topic.trim()) return;
    const ch: Channel = { ...draft, id: `ch-${Date.now()}-${nextId++}` };
    onChange({ ...config, channels: [...config.channels, ch] });
    setDraft({ id: '', name: '', wsPath: '/ws/', topic: '/topic/', enabled: true });
  };

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="settings"
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="settings__head">
          <strong>Settings</strong>
          <button className="btn btn--ghost" onClick={onClose}>
            ✕
          </button>
        </div>

        <section className="settings__section">
          <h4>Backend URL</h4>
          <p className="settings__hint">
            Where /api and /ws are proxied. Changes apply immediately (no restart).
          </p>
          <div className="settings__row">
            <input
              className="input settings__url"
              placeholder="http://localhost:8081"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
            <button className="btn btn--primary" onClick={saveUrl} disabled={saving}>
              {saving ? '…' : 'Apply'}
            </button>
          </div>
          {applied && (
            <p className="settings__applied">now proxying → {applied}</p>
          )}
        </section>

        <section className="settings__section">
          <h4>Channels</h4>
          <p className="settings__hint">
            Tick the channels to open on Connect. Paths must start with /ws.
          </p>
          <table className="settings__channels">
            <thead>
              <tr>
                <th></th>
                <th>Name</th>
                <th>WS path</th>
                <th>Topic</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {config.channels.map((c) => (
                <tr key={c.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={c.enabled}
                      onChange={(e) => patchChannel(c.id, { enabled: e.target.checked })}
                    />
                  </td>
                  <td>
                    <span
                      className="dot"
                      style={{ background: colorForChannel(c.name) }}
                    />
                    <input
                      className="input input--sm"
                      value={c.name}
                      onChange={(e) => patchChannel(c.id, { name: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="input input--sm"
                      value={c.wsPath}
                      onChange={(e) => patchChannel(c.id, { wsPath: e.target.value })}
                    />
                  </td>
                  <td>
                    <input
                      className="input input--sm"
                      value={c.topic}
                      onChange={(e) => patchChannel(c.id, { topic: e.target.value })}
                    />
                  </td>
                  <td>
                    <button
                      className="link link--danger"
                      onClick={() => removeChannel(c.id)}
                    >
                      remove
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="settings__add-row">
                <td></td>
                <td>
                  <input
                    className="input input--sm"
                    placeholder="Name"
                    value={draft.name}
                    onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    className="input input--sm"
                    placeholder="/ws/foo"
                    value={draft.wsPath}
                    onChange={(e) => setDraft({ ...draft, wsPath: e.target.value })}
                  />
                </td>
                <td>
                  <input
                    className="input input--sm"
                    placeholder="/topic/foo"
                    value={draft.topic}
                    onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
                  />
                </td>
                <td>
                  <button className="link" onClick={addChannel}>
                    + add
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
}
