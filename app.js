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
} from './src/todos.js';
import { loadTodos, saveTodos } from './src/storage.js';

const FILTER_NAMES = ['all', 'active', 'completed'];

const form = document.querySelector('#todo-form');
const newTodoInput = document.querySelector('[data-testid="new-todo"]');
const listHost = document.querySelector('#list-host');
const itemsLeft = document.querySelector('[data-testid="items-left"]');
const clearButton = document.querySelector('[data-testid="clear-completed"]');
const filterButtons = FILTER_NAMES.map((name) => [
  name,
  document.querySelector(`[data-testid="filter-${name}"]`),
]);

const list = document.createElement('ul');
list.className = 'todo-list';
list.dataset.testid = 'todo-list';
list.setAttribute('aria-label', 'Todos');

const storage = browserStorage();
let todos = loadTodos(storage);
let filter = 'all';
let editingId = null;

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const next = addTodo(todos, newTodoInput.value, createId());
  if (next === todos) return;
  newTodoInput.value = '';
  update(next);
});

for (const [name, button] of filterButtons) {
  button.addEventListener('click', () => {
    filter = name;
    render();
  });
}

clearButton.addEventListener('click', () => {
  update(clearCompleted(todos));
});

list.addEventListener('change', (event) => {
  const item = event.target.closest('[data-testid="todo-item"]');
  if (!item || !event.target.matches('[data-testid="todo-toggle"]')) return;
  update(toggleTodo(todos, item.dataset.id));
});

list.addEventListener('click', (event) => {
  const item = event.target.closest('[data-testid="todo-item"]');
  if (!item || !event.target.matches('[data-testid="todo-delete"]')) return;
  update(deleteTodo(todos, item.dataset.id));
});

list.addEventListener('dblclick', (event) => {
  const label = event.target.closest('[data-testid="todo-label"]');
  if (label) startEditing(label.closest('[data-testid="todo-item"]').dataset.id);
});

list.addEventListener('keydown', (event) => {
  const label = event.target.closest('[data-testid="todo-label"]');
  if (label && (event.key === 'Enter' || event.key === 'F2')) {
    event.preventDefault();
    startEditing(label.closest('[data-testid="todo-item"]').dataset.id);
  }
});

function update(next) {
  todos = next;
  saveTodos(storage, todos);
  render();
}

function startEditing(id) {
  editingId = id;
  render();
  const input = list.querySelector('[data-testid="todo-edit"]');
  input.focus();
  input.select();
}

function finishEditing(id, text) {
  editingId = null;
  if (text === null) {
    render();
  } else {
    update(editTodo(todos, id, text));
  }
  focusItemControl({ id, testid: 'todo-label' });
}

function render() {
  const focused = focusedItemControl();

  list.replaceChildren(...visibleTodos(todos, filter).map(renderItem));
  listHost.replaceChildren(todos.length === 0 ? renderEmptyState() : list);

  itemsLeft.textContent = itemsLeftText(countActive(todos));
  clearButton.hidden = !hasCompleted(todos);
  for (const [name, button] of filterButtons) {
    button.setAttribute('aria-pressed', String(name === filter));
  }

  focusItemControl(focused);
}

function renderItem(todo) {
  const item = document.createElement('li');
  item.className = todo.completed ? 'todo is-completed' : 'todo';
  item.dataset.testid = 'todo-item';
  item.dataset.id = todo.id;
  item.dataset.completed = String(todo.completed);

  if (todo.id === editingId) {
    item.append(renderEditInput(todo));
    return item;
  }

  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.checked = todo.completed;
  toggle.dataset.testid = 'todo-toggle';
  toggle.setAttribute('aria-label', todo.text);

  const label = document.createElement('span');
  label.className = 'todo-label';
  label.dataset.testid = 'todo-label';
  label.tabIndex = 0;
  label.textContent = todo.text;

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'todo-delete';
  remove.dataset.testid = 'todo-delete';
  remove.setAttribute('aria-label', `Delete ${todo.text}`);
  remove.textContent = '×';

  item.append(toggle, label, remove);
  return item;
}

function renderEditInput(todo) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'todo-edit';
  input.dataset.testid = 'todo-edit';
  input.setAttribute('aria-label', 'Edit todo');
  input.value = todo.text;

  // Enter, Escape and blur can all end an edit, and removing the input from the DOM can
  // fire blur too. `settled` makes sure each edit is committed or cancelled exactly once.
  let settled = false;
  const settle = (text) => {
    if (settled) return;
    settled = true;
    finishEditing(todo.id, text);
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      settle(input.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      settle(null);
    }
  });
  input.addEventListener('blur', () => settle(input.value));

  return input;
}

function renderEmptyState() {
  const message = document.createElement('p');
  message.className = 'empty-state';
  message.dataset.testid = 'empty-state';
  message.textContent = 'Nothing to do yet. Add a todo above to get started.';
  return message;
}

// Re-rendering replaces the list items, which would otherwise drop keyboard focus.
function focusedItemControl() {
  const active = document.activeElement;
  if (!active || !list.contains(active)) return null;
  const item = active.closest('[data-testid="todo-item"]');
  return { id: item.dataset.id, testid: active.dataset.testid };
}

function focusItemControl(focused) {
  if (!focused) return;
  const control = list.querySelector(
    `[data-testid="todo-item"][data-id="${CSS.escape(focused.id)}"] [data-testid="${focused.testid}"]`,
  );
  control?.focus();
}

function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    // Some browsers throw when storage is blocked. Use a store that keeps nothing.
    return { getItem: () => null, setItem: () => {} };
  }
}

// crypto.randomUUID is only available in secure contexts, so plain-HTTP pages on other hosts need a fallback.
function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

render();
