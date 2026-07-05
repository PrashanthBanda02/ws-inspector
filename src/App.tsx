import { useEffect, useMemo, useRef, useState } from 'react';
import { useInspector } from './hooks/useInspector';
import { AuthPanel } from './components/AuthPanel';
import { ConnectionBar } from './components/ConnectionBar';
import { FilterBar } from './components/FilterBar';
import { MessageList } from './components/MessageList';
import { DetailPanel } from './components/DetailPanel';
import { HealthPanel } from './components/HealthPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { getServerTarget, loadConfig, saveConfig, setServerTarget } from './config';
import type { AppConfig, Filters } from './types';

export default function App() {
  const inspector = useInspector();
  const [config, setConfig] = useState<AppConfig>(() => loadConfig());
  const [filters, setFilters] = useState<Filters>(() => ({
    connections: new Set(
      loadConfig().channels.filter((c) => c.enabled).map((c) => c.name)
    ),
    types: new Set<string>(),
    search: '',
  }));
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [pinnedId, setPinnedId] = useState<number | null>(null);
  const [showHealth, setShowHealth] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Sync the dev-server proxy target with saved config on boot.
  useEffect(() => {
    (async () => {
      try {
        if (config.backendUrl) {
          await setServerTarget(config.backendUrl);
        } else {
          const target = await getServerTarget();
          if (target) setConfig((c) => ({ ...c, backendUrl: target }));
        }
      } catch {
        /* dev server config endpoint unavailable */
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateConfig = (next: AppConfig) => {
    setConfig(next);
    saveConfig(next);
  };

  // Keep newly-enabled channels visible in the connection filter by default.
  const knownNames = useRef(new Set(filters.connections));
  useEffect(() => {
    let changed = false;
    const next = new Set(filters.connections);
    config.channels
      .filter((c) => c.enabled)
      .forEach((c) => {
        if (!knownNames.current.has(c.name)) {
          knownNames.current.add(c.name);
          next.add(c.name);
          changed = true;
        }
      });
    if (changed) setFilters((f) => ({ ...f, connections: next }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.channels]);

  const addType = (t: string) => {
    if (config.knownTypes.includes(t)) return;
    updateConfig({ ...config, knownTypes: [...config.knownTypes, t] });
  };

  const allTypes = useMemo(
    () => [...new Set([...config.knownTypes, ...inspector.seenTypes])].sort(),
    [config.knownTypes, inspector.seenTypes]
  );

  const filtered = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return inspector.messages.filter((m) => {
      if (!filters.connections.has(m.connection)) return false;
      if (filters.types.size > 0 && !filters.types.has(m.type)) return false;
      if (q && !m.raw.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [inspector.messages, filters]);

  const selected = useMemo(
    () => inspector.messages.find((m) => m.id === selectedId) ?? null,
    [inspector.messages, selectedId]
  );
  const pinned = useMemo(
    () => inspector.messages.find((m) => m.id === pinnedId) ?? null,
    [inspector.messages, pinnedId]
  );

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(filtered, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ws-inspector-${filtered.length}-msgs.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__title">
          <span className="topbar__logo" />
          WS Inspector
          <small>SockJS · STOMP</small>
        </div>
        <AuthPanel />
      </header>

      <ConnectionBar
        channels={config.channels}
        statuses={inspector.statuses}
        connected={inspector.connected}
        onConnect={() => inspector.connect(config.channels)}
        onDisconnect={inspector.disconnect}
      />

      <FilterBar
        filters={filters}
        onChange={setFilters}
        channels={config.channels}
        allTypes={allTypes}
        onAddType={addType}
        counts={{
          shown: filtered.length,
          total: inspector.messages.length,
          received: inspector.totalReceived,
        }}
        paused={inspector.paused}
        onTogglePause={() => inspector.setPaused(!inspector.paused)}
        onClear={() => {
          inspector.clear();
          setSelectedId(null);
          setPinnedId(null);
        }}
        onExport={exportJson}
        showHealth={showHealth}
        onToggleHealth={() => setShowHealth((v) => !v)}
        onOpenSettings={() => setShowSettings(true)}
      />

      <main className="content">
        <MessageList
          messages={filtered}
          selectedId={selectedId}
          onSelect={setSelectedId}
        />
        <DetailPanel
          message={selected}
          pinned={pinned}
          onPin={setPinnedId}
          onClose={() => setSelectedId(null)}
        />
        {showHealth && (
          <HealthPanel
            channels={config.channels}
            stats={inspector.stats}
            connLastTs={inspector.connLastTs}
            statuses={inspector.statuses}
            onClose={() => setShowHealth(false)}
          />
        )}
      </main>

      {showSettings && (
        <SettingsPanel
          config={config}
          onChange={updateConfig}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
