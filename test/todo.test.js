import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addTodo,
  toggleTodo,
  editTodo,
  deleteTodo,
  filterTodos,
  clearCompleted,
  countActive,
  itemsLeftText,
  parseTodos,
} from '../js/todo.js';

const sample = () => [
  { id: 'a', text: 'write', completed: false },
  { id: 'b', text: 'test', completed: true },
  { id: 'c', text: 'ship', completed: false },
];

test('addTodo appends a trimmed todo to the end', () => {
  const todos = addTodo(sample(), '  buy milk  ', 'd');
  assert.deepEqual(todos.at(-1), { id: 'd', text: 'buy milk', completed: false });
  assert.equal(todos.length, 4);
});

test('addTodo ignores empty and whitespace-only text', () => {
  const before = sample();
  assert.equal(addTodo(before, '', 'x'), before);
  assert.equal(addTodo(before, '   \t ', 'x'), before);
});

test('toggleTodo flips only the matching todo', () => {
  const todos = toggleTodo(sample(), 'a');
  assert.equal(todos[0].completed, true);
  assert.equal(todos[1].completed, true);
  assert.equal(toggleTodo(todos, 'a')[0].completed, false);
});

test('editTodo saves the trimmed text and keeps the order', () => {
  const todos = editTodo(sample(), 'b', '  reviewed  ');
  assert.deepEqual(
    todos.map((t) => t.text),
    ['write', 'reviewed', 'ship'],
  );
  assert.equal(todos[1].completed, true);
});

test('editTodo with blank text deletes the todo', () => {
  const todos = editTodo(sample(), 'b', '   ');
  assert.deepEqual(
    todos.map((t) => t.id),
    ['a', 'c'],
  );
});

test('deleteTodo removes only the matching todo', () => {
  assert.deepEqual(
    deleteTodo(sample(), 'a').map((t) => t.id),
    ['b', 'c'],
  );
  assert.equal(deleteTodo(sample(), 'missing').length, 3);
});

test('filterTodos returns all, active and completed todos', () => {
  const todos = sample();
  assert.equal(filterTodos(todos, 'all').length, 3);
  assert.deepEqual(
    filterTodos(todos, 'active').map((t) => t.id),
    ['a', 'c'],
  );
  assert.deepEqual(
    filterTodos(todos, 'completed').map((t) => t.id),
    ['b'],
  );
});

test('filterTodos rejects an unknown filter', () => {
  assert.throws(() => filterTodos(sample(), 'archived'), RangeError);
});

test('clearCompleted removes every completed todo and keeps the rest', () => {
  assert.deepEqual(
    clearCompleted(sample()).map((t) => t.id),
    ['a', 'c'],
  );
  assert.deepEqual(clearCompleted([]), []);
});

test('countActive counts todos that are not completed', () => {
  assert.equal(countActive(sample()), 2);
  assert.equal(countActive([]), 0);
});

test('itemsLeftText uses the singular only for exactly one', () => {
  assert.equal(itemsLeftText(0), '0 items left');
  assert.equal(itemsLeftText(1), '1 item left');
  assert.equal(itemsLeftText(2), '2 items left');
});

test('parseTodos reads a well-formed saved list', () => {
  const raw = JSON.stringify(sample());
  assert.deepEqual(parseTodos(raw), sample());
});

test('parseTodos treats missing or corrupt data as an empty list', () => {
  assert.deepEqual(parseTodos(null), []);
  assert.deepEqual(parseTodos('{not json'), []);
  assert.deepEqual(parseTodos('{"id":"a"}'), []);
  assert.deepEqual(parseTodos('[{"id":"a","text":"x"}]'), []);
  assert.deepEqual(parseTodos('[{"id":"a","text":"x","completed":"yes"}]'), []);
  assert.deepEqual(parseTodos('[{"id":"a","text":"   ","completed":false}]'), []);
  assert.deepEqual(
    parseTodos('[{"id":"a","text":"x","completed":false},{"id":"a","text":"y","completed":true}]'),
    [],
  );
});

test('parseTodos keeps todo text as plain data', () => {
  const raw = JSON.stringify([{ id: 'a', text: '<b>hi</b>', completed: false }]);
  assert.equal(parseTodos(raw)[0].text, '<b>hi</b>');
});
