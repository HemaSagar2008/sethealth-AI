import React from 'react';

interface ChatMarkdownProps {
  text: string;
}

function renderInline(line: string, keyPrefix: string): React.ReactNode[] {
  const tokens = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return tokens.map((tok, i) => {
    const key = `${keyPrefix}-${i}`;
    if (tok.startsWith('**') && tok.endsWith('**') && tok.length > 4) {
      return <strong key={key}>{tok.slice(2, -2)}</strong>;
    }
    if (tok.startsWith('*') && tok.endsWith('*') && tok.length > 2) {
      return (
        <em key={key} style={{ opacity: 0.88 }}>
          {tok.slice(1, -1)}
        </em>
      );
    }
    if (tok.startsWith('`') && tok.endsWith('`') && tok.length > 2) {
      return (
        <code
          key={key}
          style={{
            backgroundColor: 'rgba(18, 59, 99, 0.08)',
            padding: '1px 5px',
            borderRadius: 4,
            fontSize: '0.88em',
          }}
        >
          {tok.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={key}>{tok}</React.Fragment>;
  });
}

/**
 * Lightweight, XSS-safe Markdown renderer for chat bubbles (no dangerouslySetInnerHTML).
 */
export const ChatMarkdown: React.FC<ChatMarkdownProps> = ({ text }) => {
  const lines = text.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (idx: number) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul
        key={`ul-${idx}`}
        style={{ margin: '6px 0 8px 18px', padding: 0, lineHeight: 1.5 }}
      >
        {listItems.map((item, liIdx) => (
          <li key={`li-${idx}-${liIdx}`} style={{ marginBottom: 3 }}>
            {renderInline(item, `li-${idx}-${liIdx}`)}
          </li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('- ')) {
      listItems.push(trimmed.slice(2));
      return;
    }
    flushList(idx);
    if (!trimmed) {
      elements.push(<div key={`sp-${idx}`} style={{ height: 6 }} />);
      return;
    }
    elements.push(
      <p key={`p-${idx}`} style={{ margin: 0, lineHeight: 1.55 }}>
        {renderInline(rawLine, `p-${idx}`)}
      </p>
    );
  });
  flushList(lines.length);

  return <div>{elements}</div>;
};
