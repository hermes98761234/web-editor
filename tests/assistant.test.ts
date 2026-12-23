import assert from 'node:assert/strict';
import { test } from 'node:test';
import { partialSay, revertTabs, runAssistant, toPrompts, type Call, type Message } from '../src/application/assistant.ts';

const model = (...answers: object[]) => {
  const prompts: string[] = [];
  return { prompts, async *promptStreaming(text: string) { prompts.push(text); yield* JSON.stringify(answers.shift()).match(/.{1,7}/gs)!; } };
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
  await runAssistant(model(bad, bad, bad, bad), 'x', async () => { ran++; return 'ok'; }, { onCall: (call, result, failed) => reported.push(`${call.name} ${result} ${failed}`) });
  assert.equal(ran, 0);
  assert.equal(reported[0], 'export unknown action true');
});

test('cancelling during an action ends the conversation', async () => {
  const controller = new AbortController();
  const session = model({ say: '', calls: [{ name: 'undo', args: {} }] });
  await assert.rejects(runAssistant(session, 'x', async () => { controller.abort(); controller.signal.throwIfAborted(); return ''; }, { signal: controller.signal }));
  assert.equal(session.prompts.length, 1);
});

test('shows the reply while it is still arriving', () => {
  assert.equal(partialSay('{"say":"Hel'), 'Hel');
  assert.equal(partialSay('{"say":"a\\nb \\"q\\'), 'a\nb "q');
  assert.equal(partialSay('{"say":"x\\u04'), 'x');
  assert.equal(partialSay('{"ca'), '');
});

test('a saved chat becomes real conversation turns', () => {
  const m = (turn: string, from: Message['from'], text: string, extra = {}): Message => ({ id: text, turn, from, text, ...extra });
  const prompts = toPrompts('SYS', [
    m('0', 'summary', 'likes lists'),
    m('1', 'user', 'translate'),
    m('1', 'tool', 'done', { name: 'translate', args: { to: 'uk' } }),
    m('1', 'ai', 'Translated'),
    m('1', 'note', 'not for the model'),
  ]);
  assert.deepEqual(prompts.map((p) => p.role), ['system', 'user', 'assistant']);
  assert.match(prompts[0].content, /likes lists/);
  assert.match(prompts[2].content, /Translated.*translate/);
  assert.doesNotMatch(JSON.stringify(prompts), /not for the model/);
});

test('undoing a reply keeps what the user changed afterwards', () => {
  const tab = (id: string, content: string) => ({ id, name: id, content, encrypted: false });
  const before = [tab('a', '1'), tab('b', '1'), tab('closed', '1')];
  const after = [tab('a', 'ai'), tab('b', 'ai'), tab('made', 'ai')];
  const now = [tab('a', 'ai'), tab('b', 'user'), tab('made', 'ai'), tab('later', 'user')];
  assert.deepEqual(revertTabs(now, before, after), [tab('a', '1'), tab('b', 'user'), tab('closed', '1'), tab('later', 'user')]);
});
