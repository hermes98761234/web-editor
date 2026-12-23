/**
 * Component: Menubar (UI layer)
 * Gedit-style menu bar: File, Edit, View, Search, Tools, Documents, Help
 */

import { useState } from 'react';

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

type Item = [label: string, action: () => void, shortcut?: string] | null; // null = separator

export function Menubar(props: MenubarProps) {
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const closeAll = () => setOpenMenu(null);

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
              {items.map((item, i) => item ? (
                <button
                  key={item[0]}
                  className="gedit-menu-item"
                  role="menuitem"
                  onClick={() => { closeAll(); item[1](); }}
                >
                  {item[0]}<span className="gedit-shortcut">{item[2]}</span>
                </button>
              ) : <div key={i} className="gedit-menu-separator" />)}
            </div>
          </div>
        ))}
      </nav>

      {openMenu !== null && <div className="gedit-menu-backdrop" onClick={closeAll} />}
    </>
  );
}
