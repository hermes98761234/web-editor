/**
 * Component: BottomPanel (UI layer)
 * Gedit-style bottom panel (toggleable)
 */

import { t } from '../i18n';

export function BottomPanel() {
  return (
    <div className="gedit-bottom-panel">
      <div className="gedit-bottom-panel-header">
        <span>{t('Console')}</span>
      </div>
      <div className="gedit-bottom-panel-content">
        {t('Welcome to gedit-web. Open a file or start typing to begin.')}
      </div>
    </div>
  );
}
