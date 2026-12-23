/**
 * Component: Menubar (UI layer)
 * Gedit-style menu bar: File, Edit, View, Search, Tools, Documents, Help
 */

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
    ['File', [
      ['New', props.onNewDocument, 'Alt+N'],
      ['Open', props.onOpenFile, 'Ctrl+O'],
      ['Save', props.onSave, 'Ctrl+S'],
      ['Save As…', props.onSaveAs, 'Ctrl+Shift+S'],
      null,
      ['Export Workspace', props.onExport, 'Ctrl+E'],
      ['Import Workspace', props.onImport, 'Ctrl+I'],
    ]],
    ['Edit', [
      ['Undo', props.onUndo, 'Ctrl+Z'],
      ['Redo', props.onRedo, 'Ctrl+Y'],
      null,
      ['Cut', props.onCut, 'Ctrl+X'],
      ['Copy', props.onCopy, 'Ctrl+C'],
      ['Paste', props.onPaste, 'Ctrl+V'],
      ['Select All', props.onSelectAll, 'Ctrl+A'],
      null,
      ['Line', [
        tool('Indent', 'indent', 'Ctrl+]'),
        tool('Unindent', 'outdent', 'Ctrl+['),
        tool('Swap Line Up', 'swapLineUp', 'Ctrl+Shift+↑'),
        tool('Swap Line Down', 'swapLineDown', 'Ctrl+Shift+↓'),
        tool('Duplicate Line', 'duplicate', 'Ctrl+Shift+D'),
        tool('Delete Line', 'deleteLine', 'Ctrl+Shift+K'),
        tool('Join Lines', 'joinLines', 'Ctrl+J'),
      ]],
      ['Comment', [tool('Toggle Comment', 'toggleComment', 'Ctrl+/')]],
      ['Text', [
        tool('Insert Line Before', 'insertLineBefore', 'Ctrl+Shift+Enter'),
        tool('Insert Line After', 'insertLineAfter', 'Ctrl+Enter'),
        tool('Delete to Line Start', 'deleteToLineStart'),
        tool('Delete to Line End', 'deleteToLineEnd'),
        tool('Transpose', 'transpose'),
      ]],
      ['Convert Case', [
        tool('Title Case', 'titleCase'),
        tool('UPPER CASE', 'upperCase'),
        tool('lower case', 'lowerCase'),
        tool('sWAP cASE', 'swapCase'),
      ]],
      ['Wrap', [tool('Wrap Lines at 80', 'wrapAt80')]],
      null,
      ['Sort Lines', [
        tool('Sort Lines', 'sortLines'),
        tool('Sort Lines (Case Sensitive)', 'sortLinesCaseSensitive'),
      ]],
      ['Permute Lines', [
        tool('Reverse', 'reverseLines'),
        tool('Unique', 'uniqueLines'),
        tool('Shuffle', 'shuffleLines'),
      ]],
    ]],
    ['View', [
      ['Side Panel', props.onToggleSidePanel, 'F9'],
      ['Bottom Panel', props.onToggleBottomPanel, 'F10'],
      null,
      ['Wrap Text', props.onToggleWrap],
      ['Line Numbers', props.onToggleLineNumbers],
    ]],
    ['Search', [
      ['Find…', props.onFind, 'Ctrl+F'],
      ['Find and Replace…', props.onFind, 'Ctrl+H'],
      ['Go to Line', props.onGoToLine, 'Ctrl+G'],
    ]],
    ['Tools', [
      ['Encrypt Tab', props.onEncrypt],
      ['Decrypt Tab', props.onDecrypt],
      null,
      ['Preferences…', props.onPreferences, 'Ctrl+P'],
    ]],
    ['Documents', [['Close Tab', props.onCloseTab, 'Alt+W']]],
    ['Help', [['About gedit-web', props.onAbout]]],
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
