/**
 * Component: Menubar (UI layer)
 * Gedit-style menu bar: File, Edit, View, Search, Tools, Documents, Help
 */

import { t } from '../i18n';

import { useState } from 'react';
import type { TextToolName } from '../../domain/services/TextTools';

interface MenubarProps {
  onNewDocument: () => void;
  onOpenFile: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onExport: () => void;
  onImport: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCut: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onSelectAll: () => void;
  onTextTool: (name: TextToolName) => void;
  onFind: () => void;
  onGoToLine: () => void;
  onEncrypt: () => void;
  onDecrypt: () => void;
  onPreferences: () => void;
  onAbout: () => void;
  onToggleSidePanel: () => void;
  onAssistant: () => void;
  onToggleBottomPanel: () => void;
  onToggleWrap: () => void;
  onToggleLineNumbers: () => void;
  onCloseTab: () => void;
}

// null = separator, an array as second element = submenu
type Item = [label: string, action: (() => void) | Item[], shortcut?: string] | null;

export function Menubar(props: MenubarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const closeAll = () => {
    setOpenMenu(null);
    (document.activeElement as HTMLElement | null)?.blur(); // a focused submenu would stay open
  };
  const tool = (label: string, name: TextToolName, shortcut?: string): Item =>
    [label, () => props.onTextTool(name), shortcut];

  const renderItems = (items: Item[]) => items.map((item, i) => {
    if (!item) return <div key={i} className="gedit-menu-separator" />;
    const [label, action, shortcut] = item;
    if (Array.isArray(action)) {
      return (
        <div key={label} className="gedit-submenu">
          <button className="gedit-menu-item" role="menuitem" aria-haspopup="menu">
            {label}<span className="gedit-shortcut">›</span>
          </button>
          <div className="gedit-dropdown" role="menu">{renderItems(action)}</div>
        </div>
      );
    }
    return (
      <button key={label} className="gedit-menu-item" role="menuitem" onClick={() => { closeAll(); action(); }}>
        {label}<span className="gedit-shortcut">{shortcut}</span>
      </button>
    );
  });

  const menus: Array<[string, Item[]]> = [
    [t('File'), [
      [t('New'), props.onNewDocument, 'Alt+N'],
      [t('Open'), props.onOpenFile, 'Ctrl+O'],
      [t('Save'), props.onSave, 'Ctrl+S'],
      [t('Save As…'), props.onSaveAs, 'Ctrl+Shift+S'],
      null,
      [t('Export Workspace'), props.onExport, 'Ctrl+E'],
      [t('Import Workspace'), props.onImport, 'Ctrl+I'],
    ]],
    [t('Edit'), [
      [t('Undo'), props.onUndo, 'Ctrl+Z'],
      [t('Redo'), props.onRedo, 'Ctrl+Y'],
      null,
      [t('Cut'), props.onCut, 'Ctrl+X'],
      [t('Copy'), props.onCopy, 'Ctrl+C'],
      [t('Paste'), props.onPaste, 'Ctrl+V'],
      [t('Select All'), props.onSelectAll, 'Ctrl+A'],
      null,
      [t('Line'), [
        tool(t('Indent'), 'indent', 'Ctrl+]'),
        tool(t('Unindent'), 'outdent', 'Ctrl+['),
        tool(t('Swap Line Up'), 'swapLineUp', 'Ctrl+Shift+↑'),
        tool(t('Swap Line Down'), 'swapLineDown', 'Ctrl+Shift+↓'),
        tool(t('Duplicate Line'), 'duplicate', 'Ctrl+Shift+D'),
        tool(t('Delete Line'), 'deleteLine', 'Ctrl+Shift+K'),
        tool(t('Join Lines'), 'joinLines', 'Ctrl+J'),
      ]],
      [t('Comment'), [tool(t('Toggle Comment'), 'toggleComment', 'Ctrl+/')]],
      [t('Text'), [
        tool(t('Insert Line Before'), 'insertLineBefore', 'Ctrl+Shift+Enter'),
        tool(t('Insert Line After'), 'insertLineAfter', 'Ctrl+Enter'),
        tool(t('Delete to Line Start'), 'deleteToLineStart'),
        tool(t('Delete to Line End'), 'deleteToLineEnd'),
        tool(t('Transpose'), 'transpose'),
      ]],
      [t('Convert Case'), [
        tool(t('Title Case'), 'titleCase'),
        tool(t('UPPER CASE'), 'upperCase'),
        tool(t('lower case'), 'lowerCase'),
        tool(t('sWAP cASE'), 'swapCase'),
      ]],
      [t('Wrap'), [tool(t('Wrap Lines at 80'), 'wrapAt80')]],
      null,
      [t('Sort Lines'), [
        tool(t('Sort Lines'), 'sortLines'),
        tool(t('Sort Lines (Case Sensitive)'), 'sortLinesCaseSensitive'),
      ]],
      [t('Permute Lines'), [
        tool(t('Reverse'), 'reverseLines'),
        tool(t('Unique'), 'uniqueLines'),
        tool(t('Shuffle'), 'shuffleLines'),
      ]],
    ]],
    [t('View'), [
      [t('Side Panel'), props.onToggleSidePanel, 'F9'],
      [t('Bottom Panel'), props.onToggleBottomPanel, 'F10'],
      null,
      [t('Wrap Text'), props.onToggleWrap],
      [t('Line Numbers'), props.onToggleLineNumbers],
    ]],
    [t('Search'), [
      [t('Find…'), props.onFind, 'Ctrl+F'],
      [t('Find and Replace…'), props.onFind, 'Ctrl+H'],
      [t('Go to Line'), props.onGoToLine, 'Ctrl+G'],
    ]],
    [t('Tools'), [
      [t('AI Assistant'), props.onAssistant],
      null,
      [t('Encrypt Tab'), props.onEncrypt],
      [t('Decrypt Tab'), props.onDecrypt],
      null,
      [t('Preferences…'), props.onPreferences, 'Ctrl+P'],
    ]],
    [t('Documents'), [[t('Close Tab'), props.onCloseTab, 'Alt+W']]],
    [t('Help'), [[t('About gedit-web'), props.onAbout]]],
  ];

  return (
    <>
      <nav className="gedit-menubar" role="menubar">
        {menus.map(([title, items]) => (
          <div key={title} className="gedit-menu">
            <button
              className="gedit-menu-title"
              aria-expanded={openMenu === title}
              onClick={() => setOpenMenu(openMenu === title ? null : title)}
              onMouseEnter={() => openMenu && setOpenMenu(title)}
            >
              {title}
            </button>
            <div className={`gedit-dropdown ${openMenu === title ? 'gedit-dropdown-open' : ''}`} role="menu">
              {renderItems(items)}
            </div>
          </div>
        ))}
      </nav>

      {openMenu !== null && <div className="gedit-menu-backdrop" onClick={closeAll} />}
    </>
  );
}
