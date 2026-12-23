/**
 * Component: Markdown (UI layer)
 * The small subset chat replies use: code blocks, lists, headings, bold, inline code.
 * Builds React elements only, so model output can never inject HTML.
 */

import type { ReactNode } from 'react';
import { t } from '../i18n';

const inline = (text: string): ReactNode[] =>
  text.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((part, i) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>;
    return part;
  });

function blocks(text: string): ReactNode[] {
  const out: ReactNode[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) out.push(<ul key={out.length}>{items.map((item, i) => <li key={i}>{inline(item)}</li>)}</ul>);
    items = [];
  };
  for (const line of text.split('\n')) {
    const item = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    if (item) {
      items.push(item[1]);
      continue;
    }
    flush();
    const heading = line.match(/^#{1,4}\s+(.*)/);
    if (heading) out.push(<p key={out.length}><strong>{inline(heading[1])}</strong></p>);
    else if (line.trim()) out.push(<p key={out.length}>{inline(line)}</p>);
  }
  flush();
  return out;
}

export function Markdown({ text, onCopy, onInsert }: { text: string; onCopy: (text: string) => void; onInsert: (text: string) => void }) {
  return text.split(/```[^\n]*\n?/).map((part, i) => i % 2 ? (
    <div key={i} className="gedit-code">
      <pre>{part.replace(/\n$/, '')}</pre>
      <button className="gedit-link-btn" onClick={() => onCopy(part.replace(/\n$/, ''))}>{t('Copy code')}</button>
      <button className="gedit-link-btn" onClick={() => onInsert(part.replace(/\n$/, ''))}>{t('Insert code')}</button>
    </div>
  ) : <div key={i}>{blocks(part)}</div>);
}
