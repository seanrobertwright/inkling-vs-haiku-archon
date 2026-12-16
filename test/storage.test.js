import test from 'node:test';
import assert from 'node:assert/strict';

import { STORAGE_KEY, loadTodos, parseTodos, saveTodos } from '../src/storage.js';

function fakeStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, value),
    dump: () => Object.fromEntries(data),
  };
}

const todos = [
  { id: 1, text: 'write', completed: false },
  { id: 2, text: 'ship', completed: true },
];

test('a saved list round-trips through storage', () => {
  const storage = fakeStorage();
  saveTodos(storage, todos);
  assert.deepEqual(loadTodos(storage), todos);
  assert.ok(STORAGE_KEY.length > 0);
  assert.deepEqual(Object.keys(storage.dump()), [STORAGE_KEY]);
});

test('missing saved data loads as an empty list', () => {
  assert.deepEqual(loadTodos(fakeStorage()), []);
  assert.deepEqual(parseTodos(null), []);
  assert.deepEqual(parseTodos(undefined), []);
});

test('corrupt saved data loads as an empty list instead of throwing', () => {
  const broken = [
    'not json',
    '{',
    'null',
    '"a string"',
    '{"todos": []}',
    '[null]',
    '[{"text": "no id"}]',
    '[{"id": 1, "text": ""}]',
    '[{"id": 1, "text": "x", "completed": "yes"}]',
    '[["write"]]',
  ];
  for (const raw of broken) {
    assert.deepEqual(parseTodos(raw), [], raw);
  }
});

test('a single bad entry discards the whole list', () => {
  assert.deepEqual(parseTodos(JSON.stringify([todos[0], { id: 2, text: 7 }])), []);
});

test('a saved list keeps text and completed state', () => {
  const storage = fakeStorage();
  saveTodos(storage, [{ id: 1, text: '<b>hi</b>', completed: true }]);
  assert.deepEqual(loadTodos(storage), [{ id: 1, text: '<b>hi</b>', completed: true }]);
});
