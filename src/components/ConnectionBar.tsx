import { colorForChannel } from '../constants';
import type { Channel, ConnName, ConnStatus } from '../types';

interface Props {
  channels: Channel[];
  statuses: Record<ConnName, ConnStatus>;
  connected: boolean;
  onConnect: () => void;
  onDisconnect: () => void;
}

const STATUS_LABEL: Record<ConnStatus, string> = {
  idle: 'idle',
  connecting: 'connecting…',
  connected: 'connected',
  disconnected: 'disconnected',
  error: 'error',
};

export function ConnectionBar({
  channels,
  statuses,
  connected,
  onConnect,
  onDisconnect,
}: Props) {
  const enabled = channels.filter((c) => c.enabled);

  return (
    <div className="connbar">
      <div className="connbar__pills">
        {enabled.length === 0 ? (
          <span className="connbar__none">
            No channels enabled — open Settings to pick some.
          </span>
        ) : (
          enabled.map((c) => {
            const status = statuses[c.name] ?? 'idle';
            return (
              <span key={c.id} className={`pill pill--${status}`}>
                <span
                  className="dot"
                  style={{ background: colorForChannel(c.name) }}
                />
                {c.name}: {STATUS_LABEL[status]}
              </span>
            );
          })
        )}
      </div>
      {connected ? (
        <button className="btn btn--danger" onClick={onDisconnect}>
          Disconnect
        </button>
      ) : (
        <button
          className="btn btn--primary"
          onClick={onConnect}
          disabled={enabled.length === 0}
        >
          Connect
        </button>
      )}
    </div>
  );
}
