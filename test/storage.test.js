import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadTodos, saveTodos, STORAGE_KEY } from '../src/storage.js';

function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    getItem: (key) => (data.has(key) ? data.get(key) : null),
    setItem: (key, value) => data.set(key, String(value)),
  };
}

const failingStorage = {
  getItem() {
    throw new Error('storage disabled');
  },
  setItem() {
    throw new Error('quota exceeded');
  },
};

test('todos round-trip through storage with text and completed state', () => {
  const storage = memoryStorage();
  const todos = [
    { id: '1', text: '<b>hi</b>', completed: false },
    { id: '2', text: 'done', completed: true },
  ];
  saveTodos(storage, todos);
  assert.deepEqual(loadTodos(storage), todos);
});

test('nothing saved loads as an empty list', () => {
  assert.deepEqual(loadTodos(memoryStorage()), []);
});

test('corrupt JSON loads as an empty list', () => {
  assert.deepEqual(loadTodos(memoryStorage({ [STORAGE_KEY]: '{not json' })), []);
});

test('saved data that is not an array loads as an empty list', () => {
  assert.deepEqual(loadTodos(memoryStorage({ [STORAGE_KEY]: '{"id":"1"}' })), []);
  assert.deepEqual(loadTodos(memoryStorage({ [STORAGE_KEY]: 'null' })), []);
});

test('malformed entries are dropped and valid ones kept', () => {
  const raw = JSON.stringify([
    { id: '1', text: 'ok', completed: false },
    { id: 2, text: 'numeric id', completed: false },
    { id: '3', text: 'no flag' },
    { id: '4', text: '   ', completed: false },
    null,
    'string',
  ]);
  assert.deepEqual(loadTodos(memoryStorage({ [STORAGE_KEY]: raw })), [
    { id: '1', text: 'ok', completed: false },
  ]);
});

test('an unreadable storage loads as an empty list and saving does not throw', () => {
  assert.deepEqual(loadTodos(failingStorage), []);
  assert.doesNotThrow(() => saveTodos(failingStorage, [{ id: '1', text: 'x', completed: false }]));
});
