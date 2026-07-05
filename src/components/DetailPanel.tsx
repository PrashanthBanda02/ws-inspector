import { useState } from 'react';
import { colorForChannel } from '../constants';
import type { WsMessage } from '../types';
import { JsonView } from './JsonView';
import { DiffView } from './DiffView';

interface Props {
  message: WsMessage | null;
  pinned: WsMessage | null;
  onPin: (id: number | null) => void;
  onClose: () => void;
}

export function DetailPanel({ message, pinned, onPin, onClose }: Props) {
  const [copied, setCopied] = useState(false);
  const [mode, setMode] = useState<'payload' | 'diff'>('payload');

  if (!message) {
    return (
      <div className="detail detail--empty">
        Select a message to inspect its payload.
      </div>
    );
  }

  const pretty =
    message.parsed !== null
      ? JSON.stringify(message.parsed, null, 2)
      : message.raw;

  const isPinned = pinned?.id === message.id;
  // Diff is available once a different message is pinned.
  const canDiff = pinned !== null && pinned.id !== message.id;
  const showDiff = canDiff && mode === 'diff';

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pretty);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <div className="detail">
      <div className="detail__head">
        <div className="detail__meta">
          <strong>{message.type}</strong>
          <span
            className="badge badge--wide"
            style={{ background: colorForChannel(message.connection) }}
          >
            {message.connection}
          </span>
          <span className="detail__ts">{new Date(message.ts).toISOString()}</span>
        </div>
        <div className="detail__actions">
          {canDiff && (
            <div className="seg">
              <button
                className={`seg__btn ${mode === 'payload' ? 'seg__btn--on' : ''}`}
                onClick={() => setMode('payload')}
              >
                Payload
              </button>
              <button
                className={`seg__btn ${mode === 'diff' ? 'seg__btn--on' : ''}`}
                onClick={() => setMode('diff')}
              >
                Diff
              </button>
            </div>
          )}
          <button
            className={`btn btn--ghost ${isPinned ? 'btn--active' : ''}`}
            title="Pin this message as the diff baseline (A)"
            onClick={() => onPin(isPinned ? null : message.id)}
          >
            {isPinned ? 'Pinned A ✕' : 'Pin for diff'}
          </button>
          <button className="btn btn--ghost" onClick={copy}>
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button className="btn btn--ghost" onClick={onClose}>
            ✕
          </button>
        </div>
      </div>

      {showDiff && pinned ? (
        <DiffView a={pinned} b={message} />
      ) : (
        <JsonView text={pretty} isJson={message.parsed !== null} />
      )}
    </div>
  );
}
