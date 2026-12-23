/**
 * UI: state of the AI chat - session, history, approvals, compaction and undo.
 * The editor itself is reached only through the `editor` argument.
 */

import { useEffect, useRef, useState } from 'react';
import {
  READ_ONLY, revertTabs, runAssistant, SYSTEM_PROMPT, TEXT_LIMIT, toPrompts, transcript,
  type Call, type Message,
} from '../application/assistant';
import type { EditorApplicationService } from '../application/EditorApplicationService';
import { createSession, type ModelSession } from '../infrastructure/ChromeLanguageModel';
import { t } from './i18n';

export type AssistantSettings = {
  instructions: string;
  confirm: boolean;
  showActions: boolean;
  autoCompact: boolean;
  compactAt: number;
  maxSteps: number;
  translateTo: string;
};

const SETTINGS_KEY = 'web-editor-ai-settings';
const CHAT_KEY = 'web-editor-ai-chat';

function load<T>(key: string, fallback: T): T {
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? 'null');
    return stored === null ? fallback : Array.isArray(fallback) ? stored : { ...fallback, ...stored };
  } catch {
    return fallback;
  }
}

type Editor = {
  app: EditorApplicationService;
  runCall: (call: Call, translateTo: string, signal: AbortSignal) => Promise<string>;
  selection: () => string;
  /** Called after tabs were replaced behind the editor's back. */
  restored: () => void;
};

type Checkpoint = { before: ReturnType<EditorApplicationService['getWorkspace']>; after: ReturnType<EditorApplicationService['getWorkspace']> };

export function useAssistant(editor: Editor) {
  const { app } = editor;
  const [messages, setMessages] = useState<Message[]>(() => load<Message[]>(CHAT_KEY, []));
  const [settings, setSettings] = useState<AssistantSettings>(() => load(SETTINGS_KEY, {
    instructions: '', confirm: true, showActions: true, autoCompact: true, compactAt: 80, maxSteps: 4, translateTo: 'uk',
  }));
  const [busy, setBusy] = useState(''); // empty when idle, otherwise the progress text
  const [streaming, setStreaming] = useState('');
  const [pending, setPending] = useState<Call>(); // waiting for the user's approval
  const [usage, setUsage] = useState<number>(); // percent of the model's context

  const chat = useRef(messages);
  const session = useRef<ModelSession>(null);
  const abort = useRef<AbortController>(null);
  const decide = useRef<(answer: boolean) => void>(undefined);
  const checkpoints = useRef(new Map<string, Checkpoint>());

  const write = (next: Message[]) => {
    chat.current = next.slice(-200);
    setMessages(chat.current);
  };
  const add = (turn: string, from: Message['from'], text: string, extra: Partial<Message> = {}) =>
    write([...chat.current, { id: crypto.randomUUID(), turn, from, text, ...extra }]);

  const dropSession = () => {
    session.current?.destroy();
    session.current = null;
    setUsage(undefined);
  };

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify(messages.map((m) => ({ ...m, text: m.text.slice(0, 4000) }))));
    } catch { /* a chat that does not fit is only kept until reload */ }
  }, [messages]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }, [settings]);

  const system = () => (settings.instructions.trim() ? `${SYSTEM_PROMPT}\nThe user's instructions: ${settings.instructions.trim()}` : SYSTEM_PROMPT);

  /** The running session, or a new one that remembers the saved chat. */
  const open = async (history: Message[], signal: AbortSignal) => {
    session.current ??= await createSession(toPrompts(system(), history), signal, (p) => setBusy(p < 100 ? t('Downloading the model… {0}%', p) : t('Loading the model…')));
    return session.current;
  };

  const measure = () => {
    const s = session.current;
    const percent = s?.contextWindow ? Math.round((100 * (s.contextUsage ?? 0)) / s.contextWindow) : undefined;
    setUsage(percent);
    return percent ?? 0;
  };

  /** Run one job with the busy indicator, Stop button and error reporting. */
  const job = async (turn: string, work: (signal: AbortSignal) => Promise<void>) => {
    const controller = new AbortController();
    abort.current = controller;
    setBusy(t('Thinking…'));
    try {
      await work(controller.signal);
    } catch (e) {
      dropSession(); // it may be half way through an answer
      if (!controller.signal.aborted) add(turn, 'note', t('The assistant failed: {0}', (e as Error).message));
    } finally {
      setBusy('');
      setStreaming('');
      setPending(undefined);
    }
  };

  const summarize = async (turn: string, signal: AbortSignal) => {
    if (!chat.current.some((m) => m.from === 'user')) return;
    setBusy(t('Compacting the conversation…'));
    const summarizer = await createSession(
      [{ role: 'system', content: 'Summarize this conversation between a user and a text editor assistant in at most 120 words. Keep what the user wants, what was done, and facts needed for follow-ups.' }],
      signal,
      () => {},
    );
    if (!summarizer) return;
    try {
      let summary = '';
      for await (const chunk of summarizer.promptStreaming(transcript(chat.current).slice(-TEXT_LIMIT), { signal })) summary += chunk;
      dropSession();
      checkpoints.current.clear();
      write([{ id: crypto.randomUUID(), turn, from: 'summary', text: summary }]);
    } finally {
      summarizer.destroy();
    }
  };

  const send = async (request: string, shown = request) => {
    const turn = crypto.randomUUID();
    const history = chat.current;
    add(turn, 'user', shown);

    await job(turn, async (signal) => {
      const model = await open(history, signal);
      if (!model) {
        add(turn, 'note', t('This browser has no built-in AI. It needs Chrome 148 or newer on a computer that can run Gemini Nano.'));
        return;
      }
      setBusy(t('Thinking…')); // the download progress also reports 100% for a ready model

      const before = app.getWorkspace();
      const tab = app.getActiveTab();
      const selection = tab.encrypted ? '' : editor.selection();
      const tabList = before.tabs.map((x, i) => `${i + 1}. ${x.name}${x.id === tab.id ? ' (active)' : ''}`).join('\n');
      const state = tab.encrypted
        ? 'The active tab is encrypted.'
        : `Active tab: ${tab.content.length} characters.${selection ? `\nSelected: <document>${selection.slice(0, TEXT_LIMIT)}</document>` : ' Nothing is selected, so to rewrite the text use set_text.'}`;

      // what the text looked like when the model last saw or changed it
      let seen = { id: tab.id, content: tab.content };
      const unchanged = () => {
        if (app.getActiveTab().id === seen.id && app.getActiveTab().content === seen.content) return;
        add(turn, 'note', t('The text changed while I was working, so nothing more was applied.'));
        abort.current?.abort();
        signal.throwIfAborted();
      };
      let calls = 0;

      try {
        const reply = await runAssistant(model, `Tabs:\n${tabList}\n${state}\nRequest: ${request}`, async (call) => {
          unchanged();
          if (settings.confirm && !READ_ONLY.includes(call.name)) {
            setPending(call);
            const approved = await new Promise<boolean>((resolve) => {
              decide.current = resolve;
              signal.addEventListener('abort', () => resolve(false), { once: true });
            });
            setPending(undefined);
            signal.throwIfAborted();
            if (!approved) throw new Error('the user skipped this action');
            unchanged();
          }
          const result = await editor.runCall(call, settings.translateTo, signal);
          seen = { id: app.getActiveTab().id, content: app.getActiveTab().content };
          return result;
        }, {
          signal,
          maxSteps: settings.maxSteps,
          onSay: setStreaming,
          onCall: (call, result, failed) => {
            calls++;
            setStreaming('');
            add(turn, 'tool', result, { ...call, failed });
          },
        });
        add(turn, 'ai', reply || t('Done'));
        if (!calls) add(turn, 'note', t('(No editor actions were run.)'));
      } finally {
        const after = app.getWorkspace();
        if (JSON.stringify(after.tabs) !== JSON.stringify(before.tabs)) checkpoints.current.set(turn, { before, after });
      }

      if (settings.autoCompact && measure() >= settings.compactAt) await summarize(turn, signal);
      else measure();
    });
  };

  const undoTurn = (turn: string) => {
    const point = checkpoints.current.get(turn);
    if (!point) return;
    const activeId = point.before.tabs[point.before.activeIndex].id;
    app.replaceTabs(revertTabs(app.getWorkspace().tabs, point.before.tabs, point.after.tabs), activeId);
    checkpoints.current.delete(turn);
    editor.restored();
    add(turn, 'note', t('Changes from that reply were undone.'));
  };

  /** Take back the last request and its changes; returns its text. */
  const rewind = () => {
    const last = chat.current.findLast((m) => m.from === 'user');
    if (!last) return '';
    undoTurn(last.turn);
    write(chat.current.filter((m) => m.turn !== last.turn));
    dropSession();
    return last.text;
  };

  const clear = () => {
    abort.current?.abort();
    dropSession();
    checkpoints.current.clear();
    write([]);
  };

  return {
    messages, settings, busy, streaming, pending, usage, send, undoTurn, rewind, clear,
    canUndo: (turn: string) => checkpoints.current.has(turn),
    compact: () => job(crypto.randomUUID(), (signal) => summarize(crypto.randomUUID(), signal)),
    note: (text: string) => add(crypto.randomUUID(), 'note', text),
    /** Run one action directly (slash commands), with the same undo support. */
    direct: (shown: string, call: Call) => {
      const turn = crypto.randomUUID();
      add(turn, 'user', shown);
      return job(turn, async (signal) => {
        const before = app.getWorkspace();
        add(turn, 'tool', await editor.runCall(call, settings.translateTo, signal), { ...call, failed: false });
        checkpoints.current.set(turn, { before, after: app.getWorkspace() });
        add(turn, 'ai', t('Done')); // carries the "Undo changes" button
      });
    },
    stop: () => abort.current?.abort(),
    decide: (approved: boolean) => decide.current?.(approved),
    updateSettings: (change: Partial<AssistantSettings>) => {
      if ('instructions' in change) dropSession(); // they are part of the system prompt
      setSettings((s) => ({ ...s, ...change }));
    },
  };
}
