import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addTodo,
  toggleTodo,
  editTodo,
  deleteTodo,
  clearCompleted,
  visibleTodos,
  countActive,
  hasCompleted,
  itemsLeftText,
} from '../src/todos.js';

const sample = () => [
  { id: 'a', text: 'first', completed: false },
  { id: 'b', text: 'second', completed: true },
  { id: 'c', text: 'third', completed: false },
];

test('add appends a trimmed todo to the end and leaves the input list alone', () => {
  const before = sample();
  const after = addTodo(before, '  buy milk  ', 'd');
  assert.deepEqual(after.at(-1), { id: 'd', text: 'buy milk', completed: false });
  assert.equal(after.length, 4);
  assert.deepEqual(before, sample());
});

test('add ignores empty and whitespace-only text', () => {
  const todos = sample();
  assert.equal(addTodo(todos, '', 'x'), todos);
  assert.equal(addTodo(todos, '   \t ', 'x'), todos);
});

test('toggle flips only the matching todo', () => {
  const after = toggleTodo(sample(), 'a');
  assert.equal(after[0].completed, true);
  assert.equal(after[1].completed, true);
  assert.equal(toggleTodo(after, 'a')[0].completed, false);
});

test('toggle with an unknown id changes nothing', () => {
  assert.deepEqual(toggleTodo(sample(), 'missing'), sample());
});

test('edit replaces the text with the trimmed value and keeps the position', () => {
  const after = editTodo(sample(), 'b', '  renamed  ');
  assert.deepEqual(after.map((t) => t.text), ['first', 'renamed', 'third']);
  assert.equal(after[1].completed, true);
});

test('edit to empty or whitespace-only text deletes the todo', () => {
  assert.deepEqual(editTodo(sample(), 'b', '').map((t) => t.id), ['a', 'c']);
  assert.deepEqual(editTodo(sample(), 'b', '  ').map((t) => t.id), ['a', 'c']);
});

test('delete removes only the matching todo', () => {
  assert.deepEqual(deleteTodo(sample(), 'a').map((t) => t.id), ['b', 'c']);
});

test('filter returns all, active or completed todos in their original order', () => {
  const todos = sample();
  assert.deepEqual(visibleTodos(todos, 'all').map((t) => t.id), ['a', 'b', 'c']);
  assert.deepEqual(visibleTodos(todos, 'active').map((t) => t.id), ['a', 'c']);
  assert.deepEqual(visibleTodos(todos, 'completed').map((t) => t.id), ['b']);
});

test('clear completed removes every completed todo and keeps the rest in order', () => {
  assert.deepEqual(clearCompleted(sample()).map((t) => t.id), ['a', 'c']);
});

test('hasCompleted reports whether any todo is completed', () => {
  assert.equal(hasCompleted(sample()), true);
  assert.equal(hasCompleted(clearCompleted(sample())), false);
  assert.equal(hasCompleted([]), false);
});

test('countActive counts only todos that are not completed', () => {
  assert.equal(countActive(sample()), 2);
  assert.equal(countActive([]), 0);
});

test('counter wording is singular only for exactly one item', () => {
  assert.equal(itemsLeftText(0), '0 items left');
  assert.equal(itemsLeftText(1), '1 item left');
  assert.equal(itemsLeftText(2), '2 items left');
});
