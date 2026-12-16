import test from 'node:test';
import assert from 'node:assert/strict';

import {
  ACTIVE,
  ALL,
  COMPLETED,
  addTodo,
  clearCompleted,
  countActive,
  countLabel,
  deleteTodo,
  editTodo,
  hasCompleted,
  toggleTodo,
  visibleTodos,
} from '../src/todos.js';

const seed = () => [
  { id: 1, text: 'write', completed: false },
  { id: 2, text: 'ship', completed: true },
  { id: 3, text: 'review', completed: false },
];

test('add appends to the end and clears nothing else', () => {
  const next = addTodo(seed(), 'file taxes');
  assert.deepEqual(next[3], { id: 4, text: 'file taxes', completed: false });
  assert.equal(next.length, 4);
});

test('add trims surrounding whitespace', () => {
  const next = addTodo([], '   padded text \n');
  assert.deepEqual(next, [{ id: 1, text: 'padded text', completed: false }]);
});

test('add ignores empty and whitespace-only input', () => {
  for (const raw of ['', '   ', '\t\n ']) {
    const before = seed();
    assert.equal(addTodo(before, raw), before);
  }
});

test('add keeps text exactly as typed, markup included', () => {
  const [todo] = addTodo([], '<b>hi</b>');
  assert.equal(todo.text, '<b>hi</b>');
});

test('add never reuses an id already in the list', () => {
  const first = addTodo([], 'one');
  const second = addTodo(first, 'two');
  const afterDelete = deleteTodo(second, 1);
  const third = addTodo(afterDelete, 'three');
  assert.deepEqual(
    third.map((todo) => todo.id),
    [2, 3],
  );
});

test('add does not mutate the input list', () => {
  const before = seed();
  addTodo(before, 'extra');
  assert.equal(before.length, 3);
});

test('toggle flips completed both ways', () => {
  const off = toggleTodo(seed(), 3);
  assert.equal(off.find((todo) => todo.id === 3).completed, true);
  const on = toggleTodo(off, 3);
  assert.equal(on.find((todo) => todo.id === 3).completed, false);
  assert.equal(toggleTodo(seed(), 99).length, 3);
});

test('edit replaces text with the trimmed value', () => {
  const next = editTodo(seed(), 1, '  rewrite it  ');
  assert.equal(next.find((todo) => todo.id === 1).text, 'rewrite it');
  assert.equal(next.find((todo) => todo.id === 1).completed, false);
});

test('editing to empty text deletes the todo', () => {
  const next = editTodo(seed(), 2, '   ');
  assert.deepEqual(
    next.map((todo) => todo.id),
    [1, 3],
  );
});

test('delete removes just that todo and keeps the order', () => {
  const next = deleteTodo(seed(), 2);
  assert.deepEqual(
    next.map((todo) => todo.text),
    ['write', 'review'],
  );
});

test('filters select the right todos in insertion order', () => {
  const todos = seed();
  assert.deepEqual(
    visibleTodos(todos, ALL).map((todo) => todo.id),
    [1, 2, 3],
  );
  assert.deepEqual(
    visibleTodos(todos, ACTIVE).map((todo) => todo.id),
    [1, 3],
  );
  assert.deepEqual(
    visibleTodos(todos, COMPLETED).map((todo) => todo.id),
    [2],
  );
});

test('clear completed removes every completed todo', () => {
  assert.deepEqual(
    clearCompleted(seed()).map((todo) => todo.id),
    [1, 3],
  );
  assert.deepEqual(clearCompleted([]), []);
});

test('countActive counts only active todos', () => {
  assert.equal(countActive([]), 0);
  assert.equal(countActive(seed()), 2);
});

test('countLabel matches the required wording', () => {
  assert.equal(countLabel(0), '0 items left');
  assert.equal(countLabel(1), '1 item left');
  assert.equal(countLabel(2), '2 items left');
  assert.equal(countLabel(11), '11 items left');
});

test('hasCompleted reports whether any todo is completed', () => {
  assert.equal(hasCompleted([{ id: 1, text: 'a', completed: false }]), false);
  assert.equal(hasCompleted(seed()), true);
  assert.equal(hasCompleted([]), false);
});
