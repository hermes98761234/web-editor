/**
 * Infrastructure: Chrome's Prompt API (Gemini Nano). Free and on-device:
 * no key, and the text never leaves the computer.
 */

import type { LanguageSession } from '../application/assistant';

type Options = {
  expectedInputs: Array<{ type: 'text'; languages: string[] }>;
  expectedOutputs: Array<{ type: 'text'; languages: string[] }>;
};

declare const LanguageModel: {
  availability(options: Options): Promise<'unavailable' | 'downloadable' | 'downloading' | 'available'>;
  create(options: Options & {
    initialPrompts: Array<{ role: 'system'; content: string }>;
    signal?: AbortSignal;
    monitor?: (m: EventTarget) => void;
  }): Promise<LanguageSession & { destroy(): void }>;
};

const OPTIONS: Options = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
};

/** Null when this browser or computer cannot run the model. */
export async function createSession(system: string, signal: AbortSignal, onDownload: (percent: number) => void) {
  if (!('LanguageModel' in globalThis) || (await LanguageModel.availability(OPTIONS)) === 'unavailable') return null;
  return LanguageModel.create({
    ...OPTIONS,
    signal,
    initialPrompts: [{ role: 'system', content: system }],
    monitor: (m) => m.addEventListener('downloadprogress', (e) => onDownload(Math.round((e as ProgressEvent).loaded * 100))),
  });
}
