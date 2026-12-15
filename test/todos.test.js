import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addTodo, toggleTodo, editTodo, deleteTodo, clearCompleted,
  filterTodos, counterText, parseTodos,
} from '../src/todos.js';

test('addTodo trims text and appends', () => {
  const todos = addTodo([], '  Buy milk  ');
  assert.equal(todos.length, 1);
  assert.equal(todos[0].text, 'Buy milk');
  assert.equal(todos[0].completed, false);
  assert.ok(todos[0].id > 0);
});

test('addTodo ignores empty/whitespace input', () => {
  const todos = [{ id: 1, text: 'x', completed: false }];
  assert.equal(addTodo(todos, '   '), todos);
  assert.equal(addTodo(todos, ''), todos);
});

test('toggleTodo flips completed state', () => {
  const todos = [{ id: 1, text: 'a', completed: false }];
  const out = toggleTodo(todos, 1);
  assert.equal(out[0].completed, true);
  assert.equal(toggleTodo(out, 1)[0].completed, false);
});

test('editTodo trims and saves, deletes on empty', () => {
  const todos = [{ id: 1, text: 'a', completed: false }, { id: 2, text: 'b', completed: false }];
  const edited = editTodo(todos, 1, '  bb  ');
  assert.equal(edited.find(t => t.id === 1).text, 'bb');
  const deleted = editTodo(todos, 1, '   ');
  assert.deepEqual(deleted.map(t => t.id), [2]);
});

test('deleteTodo removes the todo', () => {
  const todos = [{ id: 1, text: 'a', completed: false }, { id: 2, text: 'b', completed: true }];
  assert.deepEqual(deleteTodo(todos, 1).map(t => t.id), [2]);
});

test('clearCompleted removes only completed', () => {
  const todos = [
    { id: 1, text: 'a', completed: true },
    { id: 2, text: 'b', completed: false },
  ];
  assert.deepEqual(clearCompleted(todos).map(t => t.id), [2]);
});

test('filterTodos filters by status', () => {
  const todos = [
    { id: 1, text: 'a', completed: false },
    { id: 2, text: 'b', completed: true },
  ];
  assert.deepEqual(filterTodos(todos, 'all').map(t => t.id), [1, 2]);
  assert.deepEqual(filterTodos(todos, 'active').map(t => t.id), [1]);
  assert.deepEqual(filterTodos(todos, 'completed').map(t => t.id), [2]);
});

test('counterText wording', () => {
  assert.equal(counterText(0), '0 items left');
  assert.equal(counterText(1), '1 item left');
  assert.equal(counterText(2), '2 items left');
  assert.equal(counterText(10), '10 items left');
});

test('parseTodos tolerates corrupt data', () => {
  assert.deepEqual(parseTodos('not json'), []);
  assert.deepEqual(parseTodos('{"a":1}'), []);
  assert.deepEqual(parseTodos('[{"id":1,"text":"  ","completed":true}]'), []);
  const good = parseTodos('[{"id":1,"text":"a","completed":true},{"id":2,"text":"b"}]');
  assert.deepEqual(good, [
    { id: 1, text: 'a', completed: true },
    { id: 2, text: 'b', completed: false },
  ]);
});
