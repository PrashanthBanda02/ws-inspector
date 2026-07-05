import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { FixedSizeList, type ListChildComponentProps } from 'react-window';
import { colorForChannel } from '../constants';
import type { WsMessage } from '../types';

const ROW_HEIGHT = 30;

function formatTime(ts: number): string {
  const d = new Date(ts);
  const p = (n: number, l = 2) => String(n).padStart(l, '0');
  return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}.${p(d.getMilliseconds(), 3)}`;
}

interface RowData {
  messages: WsMessage[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

function Row({ index, style, data }: ListChildComponentProps<RowData>) {
  const m = data.messages[index];
  const selected = m.id === data.selectedId;
  return (
    <div
      style={style}
      className={`row ${selected ? 'row--selected' : ''}`}
      onClick={() => data.onSelect(m.id)}
    >
      <span className="row__time">{formatTime(m.ts)}</span>
      <span
        className="badge"
        style={{ background: colorForChannel(m.connection) }}
        title={m.connection}
      >
        {m.connection[0]}
      </span>
      <span className={`row__type ${m.type === '(unparsed)' ? 'row__type--warn' : ''}`}>
        {m.type}
        {m.side ? <em className="row__side"> {m.side}</em> : null}
      </span>
      <span className="row__preview">{m.raw}</span>
    </div>
  );
}

interface Props {
  messages: WsMessage[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

export function MessageList({ messages, selectedId, onSelect }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<FixedSizeList>(null);
  const [height, setHeight] = useState(400);
  const atBottomRef = useRef(true);

  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.clientHeight));
    ro.observe(el);
    setHeight(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  // Follow the tail while the user is scrolled to the bottom.
  useEffect(() => {
    if (atBottomRef.current && messages.length) {
      listRef.current?.scrollToItem(messages.length - 1, 'end');
    }
  }, [messages.length]);

  return (
    <div className="msglist" ref={wrapRef}>
      {messages.length === 0 ? (
        <div className="msglist__empty">No messages match the current filters.</div>
      ) : (
        <FixedSizeList
          ref={listRef}
          height={height}
          width="100%"
          itemCount={messages.length}
          itemSize={ROW_HEIGHT}
          itemData={{ messages, selectedId, onSelect }}
          onItemsRendered={({ visibleStopIndex }) => {
            atBottomRef.current = visibleStopIndex >= messages.length - 2;
          }}
        >
          {Row}
        </FixedSizeList>
      )}
    </div>
  );
}
