// FQ-030 · renders the privacy notice (§13.4 markdown-ish text from i18n):
// **bold** headings, - bullet lists, |table| rows, *italic* intro.
// Text comes entirely from t() — nothing hard-coded here.

import type { ReactNode } from 'react';

function inline(text: string): ReactNode[] {
  // split on **bold** segments; *italic* inside the rest
  const parts: ReactNode[] = [];
  const bold = text.split(/\*\*(.+?)\*\*/g);
  bold.forEach((chunk, i) => {
    if (i % 2 === 1) {
      parts.push(<strong key={i}>{chunk}</strong>);
    } else if (chunk) {
      const ital = chunk.split(/\*(.+?)\*/g);
      ital.forEach((c, j) => {
        if (j % 2 === 1) parts.push(<em key={`${i}-${j}`}>{c}</em>);
        else if (c) parts.push(<span key={`${i}-${j}`}>{c}</span>);
      });
    }
  });
  return parts;
}

export function NoticeMarkdown({ text }: { text: string }) {
  const lines = text.split('\n');
  const out: ReactNode[] = [];
  let bullets: string[] = [];
  let table: string[][] = [];

  const flushBullets = (key: number) => {
    if (bullets.length === 0) return;
    out.push(
      <ul key={`ul-${key}`} style={{ margin: '8px 0', paddingLeft: 20 }}>
        {bullets.map((b, i) => (
          <li key={i} style={{ marginBottom: 4 }}>{inline(b)}</li>
        ))}
      </ul>,
    );
    bullets = [];
  };

  const flushTable = (key: number) => {
    if (table.length === 0) return;
    const [header, ...rows] = table;
    out.push(
      <div key={`tb-${key}`} style={{ overflowX: 'auto', margin: '8px 0' }}>
        <table style={{ borderCollapse: 'collapse', width: '100%', fontSize: 14 }}>
          <thead>
            <tr>
              {header.map((h, i) => (
                <th key={i} style={{ textAlign: 'left', borderBottom: '2px solid var(--border)', padding: '4px 6px' }}>
                  {inline(h)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => (
              <tr key={ri}>
                {r.map((c, ci) => (
                  <td key={ci} style={{ borderBottom: '1px solid var(--border)', padding: '4px 6px', verticalAlign: 'top' }}>
                    {inline(c)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>,
    );
    table = [];
  };

  lines.forEach((raw, idx) => {
    const line = raw.trim();
    if (line.startsWith('- ')) {
      flushTable(idx);
      bullets.push(line.slice(2));
      return;
    }
    if (line.startsWith('|')) {
      flushBullets(idx);
      table.push(line.split('|').slice(1, -1).map((c) => c.trim()));
      return;
    }
    flushBullets(idx);
    flushTable(idx);
    if (line === '') return;
    if (line.startsWith('**') && line.endsWith('**') && !line.slice(2, -2).includes('**')) {
      // section heading (bold-only line)
      out.push(<h3 key={idx} style={{ fontSize: 17, margin: '14px 0 4px' }}>{line.slice(2, -2)}</h3>);
    } else {
      out.push(<p key={idx} style={{ margin: '6px 0' }}>{inline(line)}</p>);
    }
  });
  flushBullets(9999);
  flushTable(9999);

  return <div>{out}</div>;
}
