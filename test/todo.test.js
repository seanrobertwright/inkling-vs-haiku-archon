import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addTodo,
  clearCompleted,
  countActive,
  deleteTodo,
  editTodo,
  filterTodos,
  formatItemsLeft,
  parseStoredTodos,
  toggleTodo,
} from '../js/todo.js';

const sample = [
  { id: 'a', text: 'write', completed: false },
  { id: 'b', text: 'test', completed: true },
  { id: 'c', text: 'ship', completed: false },
];

test('add appends a trimmed todo to the end', () => {
  const next = addTodo(sample, '  buy milk \t', 'd');
  assert.deepEqual(next.at(-1), { id: 'd', text: 'buy milk', completed: false });
  assert.equal(next.length, sample.length + 1);
  assert.deepEqual(next.slice(0, 3), sample);
});

test('add ignores empty and whitespace-only text', () => {
  assert.equal(addTodo(sample, '', 'd'), sample);
  assert.equal(addTodo(sample, '   ', 'd'), sample);
});

test('add does not mutate the input list', () => {
  const before = structuredClone(sample);
  addTodo(sample, 'new', 'd');
  assert.deepEqual(sample, before);
});

test('toggle flips completed state for only the matching todo', () => {
  const once = toggleTodo(sample, 'a');
  assert.equal(once[0].completed, true);
  assert.equal(once[1].completed, true);
  assert.equal(once[2].completed, false);
  const twice = toggleTodo(once, 'a');
  assert.equal(twice[0].completed, false);
});

test('toggle leaves the list alone for an unknown id', () => {
  assert.deepEqual(toggleTodo(sample, 'zzz'), sample);
});

test('edit saves trimmed text and keeps the todo in place', () => {
  const next = editTodo(sample, 'b', '  retest  ');
  assert.deepEqual(next[1], { id: 'b', text: 'retest', completed: true });
  assert.equal(next.length, sample.length);
});

test('edit with empty or whitespace text deletes the todo', () => {
  assert.deepEqual(
    editTodo(sample, 'b', '   ').map((todo) => todo.id),
    ['a', 'c'],
  );
  assert.deepEqual(
    editTodo(sample, 'a', '').map((todo) => todo.id),
    ['b', 'c'],
  );
});

test('delete removes only the matching todo', () => {
  assert.deepEqual(
    deleteTodo(sample, 'a').map((todo) => todo.id),
    ['b', 'c'],
  );
  assert.deepEqual(deleteTodo(sample, 'zzz'), sample);
});

test('filter returns all, active or completed todos in order', () => {
  assert.deepEqual(filterTodos(sample, 'all'), sample);
  assert.deepEqual(
    filterTodos(sample, 'active').map((todo) => todo.id),
    ['a', 'c'],
  );
  assert.deepEqual(
    filterTodos(sample, 'completed').map((todo) => todo.id),
    ['b'],
  );
});

test('clear completed removes every completed todo and keeps the rest', () => {
  const remaining = clearCompleted([...sample, { id: 'd', text: 'x', completed: true }]);
  assert.deepEqual(
    remaining.map((todo) => todo.id),
    ['a', 'c'],
  );
  assert.deepEqual(clearCompleted([sample[0]]), [sample[0]]);
});

test('countActive counts only incomplete todos', () => {
  assert.equal(countActive(sample), 2);
  assert.equal(countActive([]), 0);
});

test('items-left wording uses singular only for exactly one', () => {
  assert.equal(formatItemsLeft(0), '0 items left');
  assert.equal(formatItemsLeft(1), '1 item left');
  assert.equal(formatItemsLeft(2), '2 items left');
});

test('stored data round-trips through JSON', () => {
  assert.deepEqual(parseStoredTodos(JSON.stringify(sample)), sample);
});

test('missing or corrupt storage yields an empty list', () => {
  assert.deepEqual(parseStoredTodos(null), []);
  assert.deepEqual(parseStoredTodos(undefined), []);
  assert.deepEqual(parseStoredTodos('{not json'), []);
  assert.deepEqual(parseStoredTodos('{"id":"a"}'), []);
  assert.deepEqual(parseStoredTodos('"text"'), []);
});

test('malformed entries are dropped and valid ones kept in order', () => {
  const raw = JSON.stringify([
    null,
    42,
    { id: 'x', text: 'ok', completed: false },
    { id: 'y', text: '   ', completed: false },
    { id: 1, text: 'bad id', completed: false },
    { id: 'z', text: 'no flag' },
    { id: 'w', text: 'done', completed: true },
  ]);
  assert.deepEqual(parseStoredTodos(raw), [
    { id: 'x', text: 'ok', completed: false },
    { id: 'w', text: 'done', completed: true },
  ]);
});

test('stored text is kept as plain text, never interpreted', () => {
  const raw = JSON.stringify([{ id: 'h', text: '<b>hi</b>', completed: false }]);
  assert.equal(parseStoredTodos(raw)[0].text, '<b>hi</b>');
});
