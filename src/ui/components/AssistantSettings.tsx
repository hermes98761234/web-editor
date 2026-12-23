/**
 * Component: AssistantSettings (UI layer)
 * Settings of the AI chat, shown inside its panel.
 */

import { t } from '../i18n';
import type { AssistantSettings as Settings } from '../useAssistant';

export function AssistantSettings({ settings, onChange }: { settings: Settings; onChange: (change: Partial<Settings>) => void }) {
  const number = (key: 'compactAt' | 'maxSteps', min: number, max: number) => (
    <input
      type="number"
      min={min}
      max={max}
      value={settings[key]}
      onChange={(e) => onChange({ [key]: Math.min(max, Math.max(min, Number(e.currentTarget.value) || min)) })}
    />
  );

  return (
    <div className="gedit-assistant-settings">
      <label>
        {t('Your instructions')}
        <textarea rows={3} value={settings.instructions} onChange={(e) => onChange({ instructions: e.currentTarget.value })} />
      </label>
      <label>
        {t('Before editing')}
        <select value={settings.confirm ? 'ask' : 'apply'} onChange={(e) => onChange({ confirm: e.currentTarget.value === 'ask' })}>
          <option value="ask">{t('Ask me')}</option>
          <option value="apply">{t('Apply right away')}</option>
        </select>
      </label>
      <label className="gedit-checkbox">
        <input type="checkbox" checked={settings.showActions} onChange={(e) => onChange({ showActions: e.currentTarget.checked })} />
        {t('Show actions')}
      </label>
      <label className="gedit-checkbox">
        <input type="checkbox" checked={settings.autoCompact} onChange={(e) => onChange({ autoCompact: e.currentTarget.checked })} />
        {t('Compact automatically')}
      </label>
      <label>
        {t('Compact when memory is this full (%)')}
        {number('compactAt', 30, 95)}
      </label>
      <label>
        {t('Max steps per request')}
        {number('maxSteps', 1, 10)}
      </label>
      <label>
        {t('Translate into')}
        <select value={settings.translateTo} onChange={(e) => onChange({ translateTo: e.currentTarget.value })}>
          {[['uk', 'Українська'], ['en', 'English'], ['de', 'Deutsch'], ['es', 'Español'], ['fr', 'Français'], ['pl', 'Polski'], ['ja', '日本語'], ['zh', '中文']].map(([code, name]) => (
            <option key={code} value={code}>{name}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
