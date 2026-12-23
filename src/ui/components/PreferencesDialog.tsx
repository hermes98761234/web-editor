/**
 * Component: PreferencesDialog (UI layer)
 * Gedit-style preferences dialog
 */

import { t } from '../i18n';

import type { Language } from '../i18n';

export type Theme = 'auto' | 'light' | 'dark';

interface PreferencesDialogProps {
  language: Language;
  onLanguageChange: (language: Language) => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  open: boolean;
  onClose: () => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
  tabWidth: number;
  onTabWidthChange: (width: number) => void;
  wrapText: boolean;
  onWrapTextChange: (wrap: boolean) => void;
  lineNumbers: boolean;
  onLineNumbersChange: (show: boolean) => void;
  autoIndent: boolean;
  onAutoIndentChange: (indent: boolean) => void;
  fontFamily: string;
  onFontFamilyChange: (family: string) => void;
}

export function PreferencesDialog(props: PreferencesDialogProps) {
  if (!props.open) return null;

  return (
    <div className="gedit-dialog-overlay" onClick={props.onClose}>
      <div className="gedit-dialog" onClick={(e) => e.stopPropagation()}>
        <h2>{t('Preferences')}</h2>
        <div className="gedit-dialog-field">
          <label htmlFor="pref-language">{t('Language')}</label>
          <select
            id="pref-language"
            value={props.language}
            onChange={(e) => props.onLanguageChange(e.currentTarget.value as Language)}
          >
            <option value="en">English</option>
            <option value="uk">Українська</option>
          </select>
        </div>
        <div className="gedit-dialog-field">
          <label htmlFor="pref-theme">{t('Appearance')}</label>
          <select
            id="pref-theme"
            value={props.theme}
            onChange={(e) => props.onThemeChange(e.currentTarget.value as Theme)}
          >
            <option value="auto">{t('Auto')}</option>
            <option value="light">{t('Light')}</option>
            <option value="dark">{t('Dark')}</option>
          </select>
        </div>
        <div className="gedit-dialog-field">
          <label>{t('Font Size')}</label>
          <input
            type="number"
            min="8" max="72"
            value={props.fontSize}
            onChange={(e) => props.onFontSizeChange(parseInt(e.currentTarget.value) || 13)}
          />
        </div>
        <div className="gedit-dialog-field">
          <label>{t('Tab Width (spaces)')}</label>
          <input
            type="number"
            min="2" max="8"
            value={props.tabWidth}
            onChange={(e) => props.onTabWidthChange(parseInt(e.currentTarget.value) || 4)}
          />
        </div>
        <div className="gedit-dialog-field">
          <label>{t('Font Family')}</label>
          <select
            value={props.fontFamily}
            onChange={(e) => props.onFontFamilyChange(e.currentTarget.value)}
          >
            <option value="monospace">Monospace</option>
            <option value="'Courier New'">Courier New</option>
            <option value="Consolas">Consolas</option>
            <option value="Menlo">Menlo</option>
            <option value="'Lucida Console'">Lucida Console</option>
          </select>
        </div>
        <label className="gedit-checkbox">
          <input
            type="checkbox"
            checked={props.wrapText}
            onChange={() => props.onWrapTextChange(!props.wrapText)}
          />
          {t('Wrap Text')}
        </label>
        <label className="gedit-checkbox">
          <input
            type="checkbox"
            checked={props.lineNumbers}
            onChange={() => props.onLineNumbersChange(!props.lineNumbers)}
          />
          {t('Show line numbers')}
        </label>
        <label className="gedit-checkbox">
          <input
            type="checkbox"
            checked={props.autoIndent}
            onChange={() => props.onAutoIndentChange(!props.autoIndent)}
          />
          {t('Auto indent')}
        </label>
        <div className="gedit-dialog-actions">
          <button className="gedit-dialog-btn primary" onClick={props.onClose}>
            {t('Close')}
          </button>
        </div>
      </div>
    </div>
  );
}
