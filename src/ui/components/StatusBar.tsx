/**
 * Component: StatusBar (UI layer)
 * Gedit-style status bar with line/column, encoding, mode, etc.
 */

import { t } from '../i18n';

interface StatusBarProps {
  status: string;
  tabCount: number;
  wordCount: number;
  lineCount: number;
  encrypted: boolean;
  wrapText: boolean;
  saved: boolean;
}

export function StatusBar(props: StatusBarProps) {
  return (
    <div className="gedit-status-bar">
      <div className="gedit-status-item">{props.status}</div>
      <div className="gedit-status-separator" />
      <div className="gedit-status-item">{t('{0} words', props.wordCount)}</div>
      <div className="gedit-status-separator" />
      <div className="gedit-status-item">{t('{0} lines', props.lineCount)}</div>
      <div className="gedit-status-separator" />
      <div className="gedit-status-item">
        {props.tabCount === 1 ? t('1 tab') : t('{0} tabs', props.tabCount)}
      </div>
      <div className="gedit-status-separator" />
      <div className="gedit-status-item">
        {props.encrypted ? <span className="gedit-status-mode">{t('Enc')}</span> : <span className="gedit-status-mode">{t('Plain')}</span>}
      </div>
      <div className="gedit-status-separator" />
      <div className="gedit-status-item">
        {props.saved ? t('Autosaved') : <span className="gedit-status-error">{t('NOT SAVED: browser storage is full or unavailable')}</span>}
      </div>
      <div className="gedit-status-separator" />
      <div className="gedit-status-item">
        {props.wrapText ? t('Wrap: On') : t('Wrap: Off')}
      </div>
    </div>
  );
}
