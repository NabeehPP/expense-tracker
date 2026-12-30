import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeSplit } from '../../client/src/split.js';

const amounts = (r) => r.rows.map((x) => x.amount);

test('equal split, then editing my share or a friend', () => {
  assert.deepEqual(amounts(computeSplit(100, ['A', 'B'])), [33.34, 33.33, 33.33]);
  assert.deepEqual(amounts(computeSplit(661, ['A', 'B'], { me: '161' })), [161, 250, 250]);
  assert.deepEqual(amounts(computeSplit(600, ['A', 'B'], { a: '400' })), [100, 400, 100]);
});

test('says what is wrong when amounts do not add up', () => {
  assert.match(computeSplit(100, ['A'], { me: '80', a: '30' }).error, /more than the bill/);
  assert.match(computeSplit(100, ['A'], { me: '10', a: '30' }).error, /not assigned/);
  assert.equal(computeSplit(100, ['A'], { me: '0' }).error, '');
});
