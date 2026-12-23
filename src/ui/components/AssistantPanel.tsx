/**
 * Component: AssistantPanel (UI layer)
 * The AI chat: log, approvals, request box and slash commands.
 */

import { useEffect, useRef, useState } from 'react';
import { t } from '../i18n';
import type { useAssistant } from '../useAssistant';
import { AssistantSettings } from './AssistantSettings';
import { Markdown } from './Markdown';

interface AssistantPanelProps {
  assistant: ReturnType<typeof useAssistant>;
  onCopy: (text: string) => void;
  onInsert: (text: string) => void;
  onClose: () => void;
}

export function AssistantPanel({ assistant: ai, onCopy, onInsert, onClose }: AssistantPanelProps) {
  const [request, setRequest] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const lastUser = ai.messages.findLast((m) => m.from === 'user');

  const commands: Array<[string, string]> = [
    ['/fix', t('fix spelling and grammar')],
    ['/summarize', t('summarize the text')],
    ['/translate', t('translate (add a language code, e.g. /translate de)')],
    ['/compact', t('shorten the chat memory')],
    ['/clear', t('start a new chat')],
  ];

  useEffect(() => {
    log.current?.scrollTo(0, log.current.scrollHeight);
  }, [ai.messages, ai.busy, ai.streaming, ai.pending]);

  const submit = (text: string) => {
    const [command, argument] = text.split(/\s+/);
    if (command === '/clear') ai.clear();
    else if (command === '/compact') ai.compact();
    else if (command === '/translate') {
      // run directly: downloading a language pack is only allowed right after a key press or click
      ai.direct(text, { name: 'translate', args: argument ? { to: argument } : {} });
    } else if (command === '/fix') {
      ai.send('Read the text, correct its spelling and grammar without changing the meaning, and write the corrected text back with set_text (replace_selection if text is selected).', text);
    } else if (command === '/summarize') ai.send('Read the text and tell me a short summary of it. Do not change it.', text);
    else if (text.startsWith('/')) ai.note(t('Unknown command: {0}', command));
    else ai.send(text);
  };

  return (
    <aside className="gedit-assistant" aria-label={t('AI Assistant')}>
      <div className="gedit-assistant-header">
        <strong>{t('AI Assistant')}</strong>
        <button className="gedit-link-btn" onClick={ai.clear}>{t('New chat')}</button>
        <button className="gedit-link-btn" onClick={ai.compact} disabled={!!ai.busy}>{t('Compact')}</button>
        <button className="gedit-link-btn" aria-expanded={settingsOpen} onClick={() => setSettingsOpen(!settingsOpen)}>{t('Settings')}</button>
        <button className="gedit-tab-close" onClick={onClose} aria-label={t('Close')}>×</button>
      </div>
      {ai.usage !== undefined && (
        <label className="gedit-assistant-meter">
          {t('Memory used: {0}%', ai.usage)}
          <meter min={0} max={100} value={ai.usage} />
        </label>
      )}
      {settingsOpen && <AssistantSettings settings={ai.settings} onChange={ai.updateSettings} />}
      <div className="gedit-assistant-log" aria-live="polite" ref={log}>
        {ai.messages.length === 0 && <p>{t('Ask for a change, for example: "sort these lines and remove duplicates". Type / for commands. Runs on your computer with Chrome built-in AI. Answers can be wrong.')}</p>}
        {ai.messages.map((m) => {
          if (m.from === 'tool') {
            if (!ai.settings.showActions && !m.failed) return null;
            return (
              <details key={m.id} className={`gedit-tool-call ${m.failed ? 'failed' : ''}`}>
                <summary><code>{m.name}</code> <span>{m.failed ? t('failed') : t('done')}</span></summary>
                <div>{t('Arguments')}</div>
                <pre>{JSON.stringify(m.args, null, 2)}</pre>
                <div>{t('Result')}</div>
                <pre>{m.text}</pre>
              </details>
            );
          }
          if (m.from === 'summary') {
            return (
              <details key={m.id} className="gedit-tool-call">
                <summary>{t('Earlier messages, summarized')}</summary>
                <p>{m.text}</p>
              </details>
            );
          }
          if (m.from !== 'ai') return <p key={m.id} className={m.from}>{m.text}</p>;
          return (
            <div key={m.id} className="gedit-reply">
              <Markdown text={m.text} onCopy={onCopy} onInsert={onInsert} />
              <button className="gedit-link-btn" onClick={() => onCopy(m.text)}>{t('Copy')}</button>
              <button className="gedit-link-btn" onClick={() => onInsert(m.text)}>{t('Insert into tab')}</button>
              {ai.canUndo(m.turn) && <button className="gedit-link-btn" onClick={() => ai.undoTurn(m.turn)}>{t('Undo changes')}</button>}
            </div>
          );
        })}
        {lastUser && !ai.busy && (
          <div>
            <button className="gedit-link-btn" onClick={() => { const text = ai.rewind(); if (text) submit(text); }}>{t('Retry')}</button>
            <button className="gedit-link-btn" onClick={() => { setRequest(ai.rewind()); input.current?.focus(); }}>{t('Edit last message')}</button>
          </div>
        )}
        {ai.streaming && <p>{ai.streaming}</p>}
        {ai.pending && (
          <div className="gedit-tool-call">
            <div>{t('Allow this action?')} <code>{ai.pending.name}</code></div>
            <pre>{JSON.stringify(ai.pending.args, null, 2)}</pre>
            <button className="gedit-dialog-btn primary" onClick={() => ai.decide(true)}>{t('Apply')}</button>{' '}
            <button className="gedit-dialog-btn" onClick={() => ai.decide(false)}>{t('Skip')}</button>
          </div>
        )}
        {ai.busy && !ai.pending && <p>{ai.busy}</p>}
      </div>
      {request.startsWith('/') && !request.includes(' ') && (
        <div className="gedit-assistant-commands">
          {commands.filter(([name]) => name.startsWith(request)).map(([name, help]) => (
            <button key={name} className="gedit-link-btn" onClick={() => { setRequest(`${name} `); input.current?.focus(); }}>
              <code>{name}</code> {help}
            </button>
          ))}
        </div>
      )}
      <form
        className="gedit-assistant-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!request.trim() || ai.busy) return;
          submit(request.trim());
          setRequest('');
        }}
      >
        <input ref={input} value={request} onChange={(e) => setRequest(e.currentTarget.value)} aria-label={t('Request')} placeholder={t('Request')} />
        {ai.busy
          ? <button type="button" className="gedit-dialog-btn" onClick={ai.stop}>{t('Stop')}</button>
          : <button type="submit" className="gedit-dialog-btn primary">{t('Send')}</button>}
      </form>
    </aside>
  );
}
