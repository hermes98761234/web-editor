/**
 * Component: Toolbar (UI layer)
 * Gedit-style toolbar with icons for common actions
 */

import { t } from '../i18n';

interface ToolbarProps {
  onNewDocument: () => void;
  onOpenFile: () => void;
  onSave: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCut: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onFind: () => void;
}

export function Toolbar(props: ToolbarProps) {
  return (
    <div className="gedit-toolbar">
      <button className="gedit-toolbar-btn" title={t('New Document')} onClick={props.onNewDocument}>
        {t('New')}
      </button>
      <button className="gedit-toolbar-btn" title={t('Open')} onClick={props.onOpenFile}>
        {t('Open')}
      </button>
      <button className="gedit-toolbar-btn" title={t('Save')} onClick={props.onSave}>
        {t('Save')}
      </button>
      <div className="gedit-toolbar-separator" />
      <button className="gedit-toolbar-btn" title={t('Undo')} onClick={props.onUndo}>
        {t('Undo')}
      </button>
      <button className="gedit-toolbar-btn" title={t('Redo')} onClick={props.onRedo}>
        {t('Redo')}
      </button>
      <div className="gedit-toolbar-separator" />
      <button className="gedit-toolbar-btn" title={t('Cut')} onClick={props.onCut}>
        {t('Cut')}
      </button>
      <button className="gedit-toolbar-btn" title={t('Copy')} onClick={props.onCopy}>
        {t('Copy')}
      </button>
      <button className="gedit-toolbar-btn" title={t('Paste')} onClick={props.onPaste}>
        {t('Paste')}
      </button>
      <div className="gedit-toolbar-separator" />
      <button className="gedit-toolbar-btn" title={t('Find')} onClick={props.onFind}>
        {t('Find')}
      </button>
    </div>
  );
}
