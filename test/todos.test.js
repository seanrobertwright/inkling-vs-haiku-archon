import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addTodo,
  toggleTodo,
  editTodo,
  deleteTodo,
  visibleTodos,
  clearCompleted,
  countActive,
  itemsLeftText,
  serializeTodos,
  parseStoredTodos,
} from '../src/todos.js';

function makeTodo(id, text, completed = false) {
  return { id, text, completed };
}

const EMPTY = [];

test('add: appends to the end, trims text, starts active', () => {
  const todos = addTodo(EMPTY, '  buy milk  ', 'a');
  assert.deepEqual(todos, [makeTodo('a', 'buy milk', false)]);

  const two = addTodo(addTodo(EMPTY, 'first', 'a'), 'second', 'b');
  assert.deepEqual(two.map((t) => t.text), ['first', 'second']);
});

test('add: empty or whitespace-only input adds nothing', () => {
  assert.deepEqual(addTodo(EMPTY, '', 'a'), EMPTY);
  assert.deepEqual(addTodo(EMPTY, '   ', 'a'), EMPTY);
  assert.deepEqual(addTodo(EMPTY, '\t\n', 'a'), EMPTY);
});

test('add: markup in the text is kept as literal characters', () => {
  const todos = addTodo(EMPTY, '<b>hi</b>', 'a');
  assert.equal(todos[0].text, '<b>hi</b>');
});

test('toggle: flips completed without disturbing order or other todos', () => {
  const todos = [makeTodo('a', 'one'), makeTodo('b', 'two'), makeTodo('c', 'three')];
  const toggled = toggleTodo(todos, 'b');
  assert.deepEqual(toggled, [
    makeTodo('a', 'one', false),
    makeTodo('b', 'two', true),
    makeTodo('c', 'three', false),
  ]);
  assert.deepEqual(toggleTodo(toggled, 'b'), todos);
});

test('toggle: unknown id changes nothing', () => {
  const todos = [makeTodo('a', 'one')];
  assert.deepEqual(toggleTodo(todos, 'missing'), todos);
});

test('edit: replaces the text, trimmed', () => {
  const todos = [makeTodo('a', 'old text'), makeTodo('b', 'keep me')];
  const edited = editTodo(todos, 'a', '  new text  ');
  assert.deepEqual(edited, [makeTodo('a', 'new text'), makeTodo('b', 'keep me')]);
});

test('edit: saving empty or whitespace text deletes the todo', () => {
  const todos = [makeTodo('a', 'one'), makeTodo('b', 'two')];
  assert.deepEqual(editTodo(todos, 'a', ''), [makeTodo('b', 'two')]);
  assert.deepEqual(editTodo(todos, 'a', '   '), [makeTodo('b', 'two')]);
});

test('delete: removes the todo by id, keeps the rest in order', () => {
  const todos = [makeTodo('a', 'one'), makeTodo('b', 'two'), makeTodo('c', 'three')];
  assert.deepEqual(deleteTodo(todos, 'b'), [makeTodo('a', 'one'), makeTodo('c', 'three')]);
  assert.deepEqual(deleteTodo(todos, 'missing'), todos);
});

test('filter: active, completed and all select the right todos in order', () => {
  const todos = [
    makeTodo('a', 'one', false),
    makeTodo('b', 'two', true),
    makeTodo('c', 'three', false),
    makeTodo('d', 'four', true),
  ];
  assert.deepEqual(visibleTodos(todos, 'active').map((t) => t.id), ['a', 'c']);
  assert.deepEqual(visibleTodos(todos, 'completed').map((t) => t.id), ['b', 'd']);
  assert.deepEqual(visibleTodos(todos, 'all').map((t) => t.id), ['a', 'b', 'c', 'd']);
});

test('clear completed: removes completed todos, keeps active ones in order', () => {
  const todos = [
    makeTodo('a', 'one', true),
    makeTodo('b', 'two', false),
    makeTodo('c', 'three', true),
  ];
  assert.deepEqual(clearCompleted(todos), [makeTodo('b', 'two', false)]);
  assert.deepEqual(clearCompleted([makeTodo('a', 'done', true)]), []);
});

test('counter: counts only active todos', () => {
  const todos = [
    makeTodo('a', 'one', false),
    makeTodo('b', 'two', true),
    makeTodo('c', 'three', false),
    makeTodo('d', 'four', true),
  ];
  assert.equal(countActive(todos), 2);
  assert.equal(countActive([]), 0);
});

test('counter: exact wording for zero, one and many items', () => {
  assert.equal(itemsLeftText(0), '0 items left');
  assert.equal(itemsLeftText(1), '1 item left');
  assert.equal(itemsLeftText(2), '2 items left');
  assert.equal(itemsLeftText(7), '7 items left');
});

test('persistence: serialize/parse round-trips text and completed state', () => {
  const todos = [makeTodo('a', 'buy milk'), makeTodo('b', '<b>keep as text</b>', true)];
  const restored = parseStoredTodos(serializeTodos(todos));
  assert.deepEqual(restored, todos);
});

test('persistence: missing or corrupt saved data yields an empty list', () => {
  assert.deepEqual(parseStoredTodos(null), []);
  assert.deepEqual(parseStoredTodos(''), []);
  assert.deepEqual(parseStoredTodos('not json'), []);
  assert.deepEqual(parseStoredTodos('{"todos":[]}'), []);
  assert.deepEqual(parseStoredTodos('[1,2]'), []);
  assert.deepEqual(parseStoredTodos('[{"id":"a","text":"ok","completed":false},{"id":"b"}]'), []);
});