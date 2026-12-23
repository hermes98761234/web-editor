import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runAssistant, type Call } from '../src/application/assistant.ts';

const model = (...answers: object[]) => {
  const prompts: string[] = [];
  return { prompts, prompt: async (text: string) => { prompts.push(text); return JSON.stringify(answers.shift()); } };
};

test('runs calls in order and stops when nothing is left to read', async () => {
  const done: Call[] = [];
  const session = model({ say: 'Done', calls: [{ name: 'undo', args: {} }, { name: 'redo', args: {} }] });
  assert.equal(await runAssistant(session, 'x', async (c) => { done.push(c); return 'ok'; }), 'Done');
  assert.deepEqual(done.map((c) => c.name), ['undo', 'redo']);
  assert.equal(session.prompts.length, 1);
});

test('feeds read results back to the model', async () => {
  const session = model({ say: '', calls: [{ name: 'read_text', args: {} }] }, { say: 'It says hi', calls: [] });
  assert.equal(await runAssistant(session, 'x', async () => 'hi'), 'It says hi');
  assert.match(session.prompts[1], /read_text: hi/);
});

test('refuses actions that are not offered', async () => {
  let ran = 0;
  const bad = { say: 'ok', calls: [{ name: 'export', args: {} }] };
  const reported: string[] = [];
  await runAssistant(model(bad, bad, bad, bad), 'x', async () => { ran++; return 'ok'; }, undefined,
    (call, result, failed) => reported.push(`${call.name} ${result} ${failed}`));
  assert.equal(ran, 0);
  assert.equal(reported[0], 'export unknown action true');
});

test('cancelling during an action ends the conversation', async () => {
  const controller = new AbortController();
  const session = model({ say: '', calls: [{ name: 'undo', args: {} }] });
  await assert.rejects(runAssistant(session, 'x', async () => { controller.abort(); controller.signal.throwIfAborted(); return ''; }, controller.signal));
  assert.equal(session.prompts.length, 1);
});
