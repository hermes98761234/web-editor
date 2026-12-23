/**
 * Component: Editor (UI layer)
 * Pure presentational editor — zero hooks, all state managed by App.
 * Renders textarea with line numbers gutter.
 */

import { t } from '../i18n';

interface EditorProps {
  content: string;
  onChange: (content: string) => void;
  encrypted: boolean;
  wrapText: boolean;
  showLineNumbers: boolean;
  fontSize: number;
  tabWidth: number;
  fontFamily: string;
  autoIndent: boolean;
}

export function Editor(props: EditorProps) {
  // ponytail: gutter is hidden while wrapping (one number per line can't align); measure wrapped rows if needed
  const showGutter = props.showLineNumbers && !props.wrapText;
  const font = { fontSize: `${props.fontSize}px`, fontFamily: props.fontFamily };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (props.encrypted || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    const { value, selectionStart } = e.currentTarget;
    let text = '';
    if (e.key === 'Tab') text = '\t';
    else if (e.key === 'Enter' && props.autoIndent) {
      const line = value.slice(value.lastIndexOf('\n', selectionStart - 1) + 1, selectionStart);
      text = '\n' + (line.match(/^[ \t]*/)?.[0] ?? '');
    } else return;
    e.preventDefault();
    document.execCommand('insertText', false, text); // fires onChange
  };

  const lineNumbers = showGutter
    ? Array.from({ length: props.content.split('\n').length }, (_, i) => i + 1)
    : [];

  return (
    <div className="gedit-editor-wrapper">
      {showGutter && (
        <div className="gedit-line-numbers" style={font}>
          {lineNumbers.map((n) => (
            <div key={n} className="gedit-line-number">
              {n}
            </div>
          ))}
        </div>
      )}
      <textarea
        id="gedit-editor"
        className={`gedit-editor-textarea ${props.wrapText ? 'wrap' : ''}`}
        value={props.content}
        onChange={(e) => props.onChange(e.currentTarget.value)}
        onKeyDown={onKeyDown}
        onScroll={(e) => {
          const gutter = e.currentTarget.previousElementSibling;
          if (gutter) gutter.scrollTop = e.currentTarget.scrollTop;
        }}
        aria-label={t('Document text')}
        spellCheck={false}
        readOnly={props.encrypted}
        placeholder={props.encrypted ? t('Tab is encrypted. Decrypt to edit.') : ''}
        style={{ ...font, tabSize: props.tabWidth }}
      />
    </div>
  );
}
