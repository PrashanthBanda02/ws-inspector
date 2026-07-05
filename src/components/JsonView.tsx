import { type ReactNode } from 'react';

// Matches: strings (with optional trailing colon → object key), booleans/null,
// and numbers. Everything else (punctuation, whitespace) renders unstyled.
const TOKEN = /("(?:\\.|[^"\\])*"(?:\s*:)?)|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g;

function highlight(json: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let last = 0;
  let key = 0;
  let m: RegExpExecArray | null;
  TOKEN.lastIndex = 0;

  while ((m = TOKEN.exec(json)) !== null) {
    if (m.index > last) nodes.push(json.slice(last, m.index));
    const token = m[0];

    let cls: string;
    if (m[1] !== undefined) {
      cls = token.endsWith(':') ? 'j-key' : 'j-str';
    } else if (m[2] !== undefined) {
      cls = token === 'null' ? 'j-null' : 'j-bool';
    } else {
      cls = 'j-num';
    }

    nodes.push(
      <span key={key++} className={cls}>
        {token}
      </span>
    );
    last = m.index + token.length;
  }

  if (last < json.length) nodes.push(json.slice(last));
  return nodes;
}

/** Syntax-highlighted JSON. Falls back to plain text for non-JSON input. */
export function JsonView({ text, isJson }: { text: string; isJson: boolean }) {
  return (
    <pre className="detail__body">{isJson ? highlight(text) : text}</pre>
  );
}
