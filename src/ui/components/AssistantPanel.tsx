/**
 * Component: AssistantPanel (UI layer)
 * Request box and message log for the AI assistant.
 */

import { useState } from 'react';
import { t } from '../i18n';

export type Message = { from: 'user' | 'ai'; text: string };

interface AssistantPanelProps {
  messages: Message[];
  busy: string; // empty when idle, otherwise the progress text
  onSend: (request: string) => void;
  onStop: () => void;
  onClose: () => void;
}

export function AssistantPanel(props: AssistantPanelProps) {
  const [request, setRequest] = useState('');

  return (
    <aside className="gedit-assistant" aria-label={t('AI Assistant')}>
      <div className="gedit-side-panel-header">
        {t('AI Assistant')}
        <button className="gedit-tab-close" onClick={props.onClose} aria-label={t('Close')}>×</button>
      </div>
      <div className="gedit-assistant-log" aria-live="polite">
        {props.messages.length === 0 && <p>{t('Ask for a change, for example: "sort these lines and remove duplicates". Runs on your computer with Chrome built-in AI. Answers can be wrong; Ctrl+Z undoes edits.')}</p>}
        {props.messages.map((m, i) => <p key={i} className={m.from}>{m.text}</p>)}
        {props.busy && <p>{props.busy}</p>}
      </div>
      <form
        className="gedit-assistant-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!request.trim() || props.busy) return;
          props.onSend(request.trim());
          setRequest('');
        }}
      >
        <input value={request} onChange={(e) => setRequest(e.currentTarget.value)} aria-label={t('Request')} placeholder={t('Request')} />
        {props.busy
          ? <button type="button" className="gedit-dialog-btn" onClick={props.onStop}>{t('Stop')}</button>
          : <button type="submit" className="gedit-dialog-btn primary">{t('Send')}</button>}
      </form>
    </aside>
  );
}
