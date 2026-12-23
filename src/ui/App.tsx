/**
 * Component: App (UI layer)
 * Root Gedit shell — all state and DOM operations here.
 * Editor is pure presentational (zero hooks).
 * ALL hooks are called before any conditional return (Rules of Hooks).
 */

import { useState, useEffect, useRef } from 'react';
import { EditorApplicationService } from '../application/EditorApplicationService';
import { Menubar } from './components/Menubar';
import { Toolbar } from './components/Toolbar';
import { SidePanel } from './components/SidePanel';
import { TabsBar } from './components/TabsBar';
import { Editor } from './components/Editor';
import { BottomPanel } from './components/BottomPanel';
import { StatusBar } from './components/StatusBar';
import { FindReplaceDialog } from './components/FindReplaceDialog';
import { PreferencesDialog } from './components/PreferencesDialog';
import { AboutDialog } from './components/AboutDialog';
import { runAssistant, SYSTEM_PROMPT, TEXT_LIMIT, type Call } from '../application/assistant';
import { createSession } from '../infrastructure/ChromeLanguageModel';
import { AssistantPanel, type Message } from './components/AssistantPanel';
import { matchPosition } from './matchPosition';
import { setLanguage, t, type Language } from './i18n';
import type { Theme } from './components/PreferencesDialog';
import { IndexedDbTabRepository } from '../infrastructure/IndexedDbTabRepository';
import { WebCryptoEncryptionService } from '../infrastructure/WebCryptoEncryptionService';
import { WebCryptoExportService } from '../infrastructure/WebCryptoExportService';
import { WebCryptoImportService } from '../infrastructure/WebCryptoImportService';
import { TextTools, type TextToolName } from '../domain/services/TextTools';
import { TabFactory } from '../domain/factories/TabFactory';

type Prefs = {
  language: Language;
  theme: Theme;
  fontSize: number;
  tabWidth: number;
  wrapText: boolean;
  lineNumbers: boolean;
  autoIndent: boolean;
  fontFamily: string;
};

const PREFS_KEY = 'web-editor-prefs';

function loadPrefs(): Prefs {
  const defaults: Prefs = { language: navigator.language.startsWith('uk') ? 'uk' : 'en', theme: 'auto', fontSize: 13, tabWidth: 4, wrapText: false, lineNumbers: true, autoIndent: true, fontFamily: 'monospace' };
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}') };
  } catch {
    return defaults;
  }
}

/** Sublime Text key bindings for the tools browsers let a page use. */
function toolShortcut(e: KeyboardEvent): TextToolName | undefined {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
  if (e.shiftKey) {
    return ({ ArrowUp: 'swapLineUp', ArrowDown: 'swapLineDown', KeyD: 'duplicate', KeyK: 'deleteLine', Enter: 'insertLineBefore' } as const)[e.code as 'Enter'];
  }
  return ({ BracketRight: 'indent', BracketLeft: 'outdent', KeyJ: 'joinLines', Slash: 'toggleComment', Enter: 'insertLineAfter' } as const)[e.code as 'Enter'];
}

export default function App() {
  // Dependency injection
  const [app] = useState(() => {
    const repository = new IndexedDbTabRepository();
    const encryption = new WebCryptoEncryptionService();
    const exportService = new WebCryptoExportService();
    const importService = new WebCryptoImportService();
    const factory = new TabFactory();
    return new EditorApplicationService(repository, encryption, exportService, importService, factory);
  });

  const [initialized, setInitialized] = useState(false);
  // the key is stored, so the message follows a language change
  const [status, setStatusState] = useState<[string, Array<string | number>]>(['Initializing…', []]);
  const setStatus = (key: string, ...args: Array<string | number>) => setStatusState([key, args]);
  const [sidePanelOpen, setSidePanelOpen] = useState(true);
  const [bottomPanelOpen, setBottomPanelOpen] = useState(false);
  const [findReplaceOpen, setFindReplaceOpen] = useState(false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [prefs, setPrefs] = useState<Prefs>(loadPrefs);
  const setPref = <K extends keyof Prefs>(key: K, value: Prefs[K]) =>
    setPrefs((prev) => ({ ...prev, [key]: value }));
  setLanguage(prefs.language);

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [busy, setBusy] = useState('');
  const abort = useRef<AbortController>(null);
  // Bumped after every service mutation so App re-reads tab state
  const [, setRevision] = useState(0);
  const refresh = () => setRevision((r) => r + 1);

  // Undo history per tab id (session only)
  const histories = useRef(new Map<string, { stack: string[]; index: number }>());

  useEffect(() => {
    app.watchSaveStatus(() => setRevision((r) => r + 1));
    app.initialize().then(() => {
      setInitialized(true);
      setStatusState(['Ready', []]);
    }).catch(() => {
      setInitialized(true);
      setStatusState(['Init failed', []]);
    });
  }, [app]);

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.lang = prefs.language;
  }, [prefs.theme, prefs.language]);

  useEffect(() => {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const editor = () => document.getElementById('gedit-editor') as HTMLTextAreaElement | null;

  /** Every edit of the active tab goes through here so it can be undone. */
  const change = (content: string) => {
    const tab = app.getActiveTab();
    if (tab.encrypted) return;
    const h = histories.current.get(tab.id) ?? { stack: [tab.content], index: 0 };
    h.stack = [...h.stack.slice(0, h.index + 1), content].slice(-500);
    h.index = h.stack.length - 1;
    histories.current.set(tab.id, h);
    app.setActiveContent(content);
    refresh();
  };

  const step = (delta: -1 | 1) => {
    const h = histories.current.get(app.getActiveTab().id);
    const content = h?.stack[h.index + delta];
    if (!h || content === undefined || app.getActiveTab().encrypted) return;
    h.index += delta;
    app.setActiveContent(content);
    refresh();
    if (delta < 0) setStatus('Undo');
    else setStatus('Redo');
  };

  /** Focus the editor, select a range and scroll it into view. */
  const select = (start: number, end: number) => {
    const el = editor();
    if (!el) return;
    el.focus();
    el.setSelectionRange(start, end);
    const { top, left, width } = matchPosition(el, start, end);
    el.scrollTop = Math.max(0, top - el.clientHeight / 2);
    const visible = left >= el.scrollLeft && left + width <= el.scrollLeft + el.clientWidth;
    if (!visible) el.scrollLeft = Math.max(0, left - el.clientWidth / 4);
  };

  /** Replace the current selection, keeping the caret after the inserted text. */
  const insert = (text: string) => {
    const el = editor();
    if (!el || el.readOnly) return;
    const { selectionStart: start, selectionEnd: end, value } = el;
    change(value.slice(0, start) + text + value.slice(end));
    requestAnimationFrame(() => select(start + text.length, start + text.length));
  };

  const applyTool = (name: TextToolName) => {
    const el = editor();
    if (!el || el.readOnly) return;
    const next = TextTools[name](
      { value: el.value, start: el.selectionStart, end: el.selectionEnd },
      { fileName: app.getActiveTab().name, tabWidth: prefs.tabWidth },
    );
    if (next.value !== el.value) change(next.value);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(next.start, next.end);
    });
  };

  const switchTab = (index: number) => {
    app.switchTab(index);
    refresh();
  };

  const closeTab = (index: number) => {
    const tab = app.getWorkspace().tabs[index];
    if (tab.content && !confirm(t('Close "{0}"? Its text is removed from this browser.', tab.name))) return;
    app.closeTab(index);
    histories.current.delete(tab.id);
    refresh();
  };

  const newTab = () => {
    app.newTab();
    refresh();
  };

  const openFile = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      app.openFile(file.name, await file.text());
      refresh();
      setStatus('Opened {0}', file.name);
    };
    input.click();
  };

  const save = () => {
    app.saveActiveFile();
    setStatus('File downloaded');
  };

  const saveAs = () => {
    const name = prompt(t('Save as:'), app.getActiveTab().name)?.trim();
    if (!name) return;
    app.saveActiveFileAs(name);
    refresh();
    setStatus('Saved as {0}', name);
  };

  const exportWorkspace = async () => {
    const { uri } = app.exportWorkspace();
    try {
      await navigator.clipboard.writeText(uri);
      setStatus('Workspace link copied to clipboard');
    } catch {
      prompt(t('Copy the workspace link:'), uri);
    }
  };

  const importWorkspace = () => {
    const uri = prompt(t('Enter share link (data: URI). This replaces all open tabs.'));
    if (!uri) return;
    const ok = app.importWorkspace(uri);
    if (ok) histories.current.clear();
    refresh();
    if (ok) setStatus('Workspace imported');
    else setStatus('Invalid share link');
  };

  const findNext = (search: string) => {
    const el = editor();
    if (!el || !search) return;
    const text = el.value.toLowerCase();
    const needle = search.toLowerCase();
    let pos = text.indexOf(needle, el.selectionEnd);
    if (pos === -1) pos = text.indexOf(needle);
    if (pos === -1) setStatus('No match found for "{0}"', search);
    else select(pos, pos + search.length);
  };

  const replace = (search: string, replacement: string) => {
    const el = editor();
    if (!el || !search) return;
    const selected = el.value.slice(el.selectionStart, el.selectionEnd);
    if (selected.toLowerCase() === search.toLowerCase()) insert(replacement);
    else findNext(search);
  };

  const replaceAll = (search: string, replacement: string) => {
    if (!search) return;
    const content = app.getActiveTab().content;
    const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    const count = content.match(regex)?.length ?? 0;
    // function replacement: "$&" etc. in the replacement text stay literal
    if (count) change(content.replace(regex, () => replacement));
    setStatus('Replaced {1} occurrence(s) of "{0}"', search, count);
  };

  const copy = async () => {
    const el = editor();
    if (!el || el.selectionStart === el.selectionEnd) return false;
    try {
      await navigator.clipboard.writeText(el.value.slice(el.selectionStart, el.selectionEnd));
      return true;
    } catch {
      setStatus('Clipboard is not available');
      return false;
    }
  };

  const cut = async () => {
    if (await copy()) insert('');
  };

  const paste = async () => {
    try {
      insert(await navigator.clipboard.readText());
    } catch {
      setStatus('Clipboard access denied. Use Ctrl+V.');
    }
  };

  const selectAll = () => {
    editor()?.focus();
    editor()?.select();
  };

  const encrypt = async () => {
    if (app.getActiveTab().encrypted) return setStatus('Tab is already encrypted');
    const pwd = prompt(t('Enter password to encrypt this tab'));
    if (!pwd) return;
    // a typo here would make the text unrecoverable
    if (prompt(t('Repeat the password')) !== pwd) return setStatus('Passwords do not match');
    histories.current.delete(app.getActiveTab().id); // history holds plaintext
    await app.encryptActiveTab(pwd);
    refresh();
    setStatus('Tab encrypted');
  };

  const decrypt = async () => {
    if (!app.getActiveTab().encrypted) return setStatus('Tab is not encrypted');
    const pwd = prompt(t('Enter password to decrypt this tab'));
    if (!pwd) return;
    const ok = await app.decryptActiveTab(pwd);
    refresh();
    if (ok) setStatus('Tab decrypted');
    else setStatus('Decryption failed');
  };

  const goToLine = () => {
    const input = prompt(t('Go to line:'));
    if (!input) return;
    const textLines = app.getActiveTab().content.split('\n');
    const line = Number(input);
    if (!Number.isInteger(line) || line < 1 || line > textLines.length) {
      return setStatus('Invalid line number (1-{0})', textLines.length);
    }
    const offset = textLines.slice(0, line - 1).reduce((sum, l) => sum + l.length + 1, 0);
    select(offset, offset);
    setStatus('Line {0}', line);
  };

  /** Run one action requested by the model. Throwing reports the reason back to it. */
  const runCall = async ({ name, args }: Call): Promise<string> => {
    const text = (key: string) => {
      if (typeof args[key] !== 'string') throw new Error(`"${key}" must be a string`);
      return args[key] as string;
    };
    const tabs = app.getWorkspace().tabs;
    const tabIndex = () => {
      const i = Number(args.tab) - 1;
      if (!tabs[i]) throw new Error(`there is no tab ${args.tab}`);
      return i;
    };
    const editable = () => {
      if (app.getActiveTab().encrypted) throw new Error('the tab is encrypted');
    };
    const content = () => app.getActiveTab().content;

    switch (name) {
      case 'read_text':
        editable();
        return `<document>${content().slice(0, TEXT_LIMIT)}</document>${content().length > TEXT_LIMIT ? ' (truncated)' : ''}`;
      case 'set_text':
        editable();
        // the model saw only the beginning, so rewriting would drop the rest
        if (content().length > TEXT_LIMIT) throw new Error('the document is too long to rewrite as a whole');
        change(text('text'));
        break;
      case 'replace_selection': editable(); insert(text('text')); break;
      case 'append_text':
        editable();
        change(content() && !content().endsWith('\n') ? `${content()}\n${text('text')}` : content() + text('text'));
        break;
      case 'replace_all': editable(); replaceAll(text('find'), text('replacement')); break;
      case 'text_tool': {
        editable();
        const tool = text('tool');
        if (!Object.hasOwn(TextTools, tool)) throw new Error('unknown tool');
        applyTool(tool as TextToolName);
        break;
      }
      case 'go_to_line': {
        const lines = content().split('\n');
        const line = Number(args.line);
        if (!Number.isInteger(line) || !lines[line - 1] && lines[line - 1] !== '') throw new Error('no such line');
        const offset = lines.slice(0, line - 1).reduce((sum, l) => sum + l.length + 1, 0);
        select(offset, offset);
        break;
      }
      case 'find': findNext(text('text')); break;
      case 'new_tab': {
        const title = typeof args.name === 'string' && args.name.trim() ? args.name : 'Untitled';
        app.openFile(title, typeof args.text === 'string' ? args.text : '');
        refresh();
        break;
      }
      case 'switch_tab': switchTab(tabIndex()); break;
      case 'rename_tab':
        app.renameActiveTab(text('name'));
        refresh();
        break;
      case 'close_tab': {
        const before = tabs[tabIndex()].id;
        closeTab(tabIndex());
        if (app.getWorkspace().tabs.some((tab) => tab.id === before)) throw new Error('the user declined');
        break;
      }
      case 'undo': step(-1); break;
      case 'redo': step(1); break;
      case 'set_preference': {
        const { key, value } = args;
        if (key === 'theme' && ['auto', 'light', 'dark'].includes(value as string)) setPref(key, value as Theme);
        else if (key === 'language' && (value === 'en' || value === 'uk')) setPref(key, value);
        else if (key === 'fontSize' && Number(value) >= 8 && Number(value) <= 72) setPref(key, Number(value));
        else if ((key === 'wrapText' || key === 'lineNumbers') && typeof value === 'boolean') setPref(key, value);
        else throw new Error('unsupported preference or value');
        break;
      }
      case 'show_panel':
        if (args.panel === 'side') setSidePanelOpen(args.visible !== false);
        else if (args.panel === 'bottom') setBottomPanelOpen(args.visible !== false);
        else throw new Error('unknown panel');
        break;
    }
    // let React render, so the next action sees the new editor contents
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return 'done';
  };

  const askAssistant = async (request: string) => {
    const say = (from: 'user' | 'ai', message: string) => setMessages((m) => [...m, { from, text: message }]);
    // each request gets a fresh session, so remind it what was just said and done
    const history = messages.slice(-8).map((m) => m.from === 'tool'
      ? `You ran ${m.name} ${JSON.stringify(m.args).slice(0, 300)}${m.failed ? ' (failed)' : ''}`
      : `${m.from === 'user' ? 'User' : 'You said'}: ${m.text.slice(0, 300)}`).join('\n').slice(-2000);
    say('user', request);
    setBusy(t('Thinking…'));
    const controller = new AbortController();
    abort.current = controller;
    try {
      // ponytail: memory is a short text recap; keep one session if that proves too little
      const session = await createSession(SYSTEM_PROMPT, controller.signal, (p) => setBusy(t('Downloading the model… {0}%', p)));
      if (!session) {
        say('ai', t('This browser has no built-in AI. It needs Chrome 148 or newer on a computer that can run Gemini Nano.'));
        return;
      }
      try {
        setBusy(t('Thinking…')); // the download progress also reports 100% for a ready model
        const tab = app.getActiveTab();
        const sent = tab.content;
        const el = editor();
        const selection = el && !tab.encrypted ? el.value.slice(el.selectionStart, el.selectionEnd) : '';
        const tabList = app.getWorkspace().tabs.map((x, i) => `${i + 1}. ${x.name}${x.id === tab.id ? ' (active)' : ''}`).join('\n');
        const state = tab.encrypted
          ? 'The active tab is encrypted.'
          : `Active tab: ${sent.length} characters.${selection ? `\nSelected: <document>${selection.slice(0, TEXT_LIMIT)}</document>` : ' Nothing is selected.'}`;
        let checked = false;
        let calls = 0;
        const recap = history ? `Earlier in this conversation:\n${history}\n\n` : '';
        const reply = await runAssistant(session, `${recap}Tabs:\n${tabList}\n${state}\nRequest: ${request}`, (call) => {
          // the answer takes seconds; do not edit something the user has since changed
          if (!checked && (app.getActiveTab().id !== tab.id || app.getActiveTab().content !== sent)) {
            controller.abort();
            say('ai', t('The text changed while I was working, so nothing was applied.'));
            controller.signal.throwIfAborted();
          }
          checked = true;
          return runCall(call);
        }, controller.signal, (call, result, failed) => {
          calls++;
          setMessages((m) => [...m, { from: 'tool', ...call, result, failed }]);
        });
        say('ai', reply || t('Done'));
        if (!calls) say('ai', t('(No editor actions were run.)'));
      } finally {
        session.destroy();
      }
    } catch (e) {
      if (!controller.signal.aborted) say('ai', t('The assistant failed: {0}', (e as Error).message));
    } finally {
      setBusy('');
    }
  };

  const toggleSidePanel = () => setSidePanelOpen((v) => !v);
  const toggleBottomPanel = () => setBottomPanelOpen((v) => !v);

  // Re-subscribed each render so the handler never sees stale state
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!initialized) return;
      // on a Cyrillic (or other non-Latin) layout fall back to the physical key
      const key = /^Key[A-Z]$/.test(e.code) && !/^[a-z]$/i.test(e.key) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();
      let action: (() => void) | undefined;
      const tool = e.target === editor() ? toolShortcut(e) : undefined;
      if (tool) action = () => applyTool(tool);
      // while Find is open, Enter means "next match" (in the editor it would overwrite the match)
      const findEnter = findReplaceOpen && e.key === 'Enter' && !e.ctrlKey && !e.shiftKey && !e.altKey && !e.metaKey
        && (e.target === editor() || (e.target instanceof HTMLInputElement && !!e.target.closest('.find')));
      if (findEnter) action = () => findNext(findText);
      else if (tool) {
        // handled above
      } else if (e.key === 'Escape') {
        action = () => { setFindReplaceOpen(false); setPreferencesOpen(false); setAboutOpen(false); };
      } else if (e.key === 'F9') action = toggleSidePanel;
      else if (e.key === 'F10') action = toggleBottomPanel;
      else if (e.altKey && !e.ctrlKey) {
        // Ctrl+N and Ctrl+W are reserved by browsers, hence Alt
        if (e.code === 'KeyN') action = newTab;
        if (e.code === 'KeyW') action = () => closeTab(app.getActiveIndex());
      } else if (e.ctrlKey || e.metaKey) {
        const typingElsewhere = e.target instanceof HTMLInputElement;
        if (key === 'o') action = openFile;
        else if (key === 's') action = e.shiftKey ? saveAs : save;
        else if (key === 'e') action = exportWorkspace;
        else if (key === 'i') action = importWorkspace;
        else if (key === 'f' || key === 'h') action = () => setFindReplaceOpen(true);
        else if (key === 'g') action = goToLine;
        else if (key === 'p') action = () => setPreferencesOpen(true);
        else if (key === 'z' && !typingElsewhere) action = () => step(e.shiftKey ? 1 : -1);
        else if (key === 'y' && !typingElsewhere) action = () => step(1);
      }
      if (!action) return;
      e.preventDefault();
      if (findEnter) e.stopPropagation(); // keep the editor's auto indent out of it
      action();
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });

  if (!initialized) {
    return (
      <div className="gedit-app" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <div className="gedit-status-item">{t(status[0], ...status[1])}</div>
      </div>
    );
  }

  const activeTab = app.getActiveTab();
  const workspace = app.getWorkspace();
  const wordCount = activeTab.encrypted ? 0 : activeTab.content.trim().split(/\s+/).filter(Boolean).length;
  const lines = activeTab.content.split('\n').length;

  return (
    <div className="gedit-app">
      <Menubar
        onNewDocument={newTab}
        onOpenFile={openFile}
        onSave={save}
        onSaveAs={saveAs}
        onExport={exportWorkspace}
        onImport={importWorkspace}
        onUndo={() => step(-1)}
        onRedo={() => step(1)}
        onCut={cut}
        onCopy={copy}
        onPaste={paste}
        onSelectAll={selectAll}
        onTextTool={applyTool}
        onFind={() => setFindReplaceOpen(true)}
        onGoToLine={goToLine}
        onEncrypt={encrypt}
        onDecrypt={decrypt}
        onPreferences={() => setPreferencesOpen(true)}
        onAbout={() => setAboutOpen(true)}
        onToggleSidePanel={toggleSidePanel}
        onAssistant={() => setAssistantOpen((v) => !v)}
        onToggleBottomPanel={toggleBottomPanel}
        onToggleWrap={() => setPref('wrapText', !prefs.wrapText)}
        onToggleLineNumbers={() => setPref('lineNumbers', !prefs.lineNumbers)}
        onCloseTab={() => closeTab(app.getActiveIndex())}
      />
      <Toolbar
        onNewDocument={newTab}
        onOpenFile={openFile}
        onSave={save}
        onUndo={() => step(-1)}
        onRedo={() => step(1)}
        onCut={cut}
        onCopy={copy}
        onPaste={paste}
        onFind={() => setFindReplaceOpen(true)}
      />
      <div className="gedit-main">
        {sidePanelOpen && <SidePanel
          tabs={workspace.tabs}
          activeIndex={app.getActiveIndex()}
          onSwitch={switchTab}
        />}
        <div className="gedit-editor-area">
          <TabsBar
            tabs={workspace.tabs}
            activeIndex={app.getActiveIndex()}
            onSwitch={switchTab}
            onClose={closeTab}
            onNewTab={newTab}
          />
          <Editor
            key={activeTab.id}
            content={activeTab.content}
            onChange={change}
            encrypted={activeTab.encrypted}
            wrapText={prefs.wrapText}
            showLineNumbers={prefs.lineNumbers}
            fontSize={prefs.fontSize}
            tabWidth={prefs.tabWidth}
            fontFamily={prefs.fontFamily}
            autoIndent={prefs.autoIndent}
          />
        </div>
        {assistantOpen && <AssistantPanel
          messages={messages}
          busy={busy}
          onSend={askAssistant}
          onStop={() => abort.current?.abort()}
          onClose={() => setAssistantOpen(false)}
        />}
      </div>
      {bottomPanelOpen && <BottomPanel />}
      <StatusBar
        status={t(status[0], ...status[1])}
        tabCount={workspace.tabs.length}
        wordCount={wordCount}
        lineCount={lines}
        encrypted={activeTab.encrypted}
        wrapText={prefs.wrapText}
        saved={!app.saveFailed}
      />
      <FindReplaceDialog
        open={findReplaceOpen}
        onClose={() => setFindReplaceOpen(false)}
        findText={findText}
        onFindTextChange={setFindText}
        replaceText={replaceText}
        onReplaceTextChange={setReplaceText}
        onFindNext={findNext}
        onReplace={replace}
        onReplaceAll={replaceAll}
      />
      <PreferencesDialog
        language={prefs.language}
        onLanguageChange={(v) => setPref('language', v)}
        theme={prefs.theme}
        onThemeChange={(v) => setPref('theme', v)}
        open={preferencesOpen}
        onClose={() => setPreferencesOpen(false)}
        fontSize={prefs.fontSize}
        onFontSizeChange={(v) => setPref('fontSize', v)}
        tabWidth={prefs.tabWidth}
        onTabWidthChange={(v) => setPref('tabWidth', v)}
        wrapText={prefs.wrapText}
        onWrapTextChange={(v) => setPref('wrapText', v)}
        lineNumbers={prefs.lineNumbers}
        onLineNumbersChange={(v) => setPref('lineNumbers', v)}
        autoIndent={prefs.autoIndent}
        onAutoIndentChange={(v) => setPref('autoIndent', v)}
        fontFamily={prefs.fontFamily}
        onFontFamilyChange={(v) => setPref('fontFamily', v)}
      />
      <AboutDialog
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
      />
    </div>
  );
}
