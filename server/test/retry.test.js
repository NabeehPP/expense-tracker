import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explain, withRetry } from '../utils/gemini.js';

const fail = (status) => Object.assign(new Error(`status ${status}`), { status });
const run = (outcomes) => {
  const calls = [];
  return {
    calls,
    result: withRetry(['main', 'backup'], async (model) => {
      calls.push(model);
      const next = outcomes.shift();
      if (typeof next === 'number') throw fail(next);
      return next;
    }, 0),
  };
};

test('a busy model is retried, then the backup is used', async () => {
  const { calls, result } = run([503, 503, 'ok']);
  assert.equal(await result, 'ok');
  assert.deepEqual(calls, ['main', 'main', 'backup']);
});

test('a bad key stops at once', async () => {
  const { calls, result } = run([403]);
  await assert.rejects(result, { status: 403 });
  assert.equal(calls.length, 1);
});

test('when everything is busy the message says so', async () => {
  const { result } = run([503, 503, 404]);
  const err = await result.catch((e) => e);
  assert.match(explain(err).message, /busy/);
});
