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
} from './todo.js';

const STORAGE_KEY = 'todo-app.todos';

const testId = (id) => document.querySelector(`[data-testid="${id}"]`);

const newTodoForm = document.querySelector('.new-todo');
const newTodoInput = testId('new-todo');
const body = document.getElementById('body');
const itemsLeft = testId('items-left');
const clearButton = testId('clear-completed');
const filterButtons = {
  all: testId('filter-all'),
  active: testId('filter-active'),
  completed: testId('filter-completed'),
};

const state = {
  todos: loadTodos(),
  filter: 'all',
  editingId: null,
};

// Names the control that should take focus after the next render. When unset,
// render() keeps focus on the control it replaced.
let pendingFocus = null;

function loadTodos() {
  try {
    return parseTodos(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
  } catch {
    // Storage can be unavailable (e.g. blocked by the browser); the app keeps working in memory.
  }
}

function update(todos) {
  state.todos = todos;
  saveTodos();
  render();
}

function createId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function el(tag, attrs, children = []) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    node.setAttribute(name, value);
  }
  node.append(...children);
  return node;
}

function startEdit(id) {
  state.editingId = id;
  render();
}

// Guarded by editingId so a blur that follows Enter or Escape does not save twice.
function finishEdit(id, text) {
  if (state.editingId !== id) return;
  state.editingId = null;
  update(editTodo(state.todos, id, text));
}

function cancelEdit(id) {
  if (state.editingId !== id) return;
  state.editingId = null;
  render();
}

function renderToggle(todo) {
  const toggle = el('input', {
    type: 'checkbox',
    class: 'todo-toggle',
    'data-testid': 'todo-toggle',
    'aria-label': todo.text,
    'data-focus-key': `toggle:${todo.id}`,
  });
  toggle.checked = todo.completed;
  toggle.addEventListener('change', () => update(toggleTodo(state.todos, todo.id)));
  return toggle;
}

function renderLabel(todo) {
  const label = el(
    'span',
    {
      class: 'todo-label',
      'data-testid': 'todo-label',
      tabindex: '0',
      'data-focus-key': `label:${todo.id}`,
    },
    [todo.text],
  );
  label.addEventListener('dblclick', () => startEdit(todo.id));
  label.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    startEdit(todo.id);
  });
  return label;
}

function renderEditInput(todo) {
  const input = el('input', {
    type: 'text',
    class: 'todo-edit',
    'data-testid': 'todo-edit',
    'aria-label': 'Edit todo',
    autocomplete: 'off',
  });
  input.value = todo.text;
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      pendingFocus = `label:${todo.id}`;
      finishEdit(todo.id, input.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      pendingFocus = `label:${todo.id}`;
      cancelEdit(todo.id);
    }
  });
  input.addEventListener('blur', () => finishEdit(todo.id, input.value));
  return input;
}

function renderDelete(todo) {
  const button = el(
    'button',
    {
      type: 'button',
      class: 'todo-delete',
      'data-testid': 'todo-delete',
      'aria-label': `Delete ${todo.text}`,
    },
    ['×'],
  );
  button.addEventListener('click', () => {
    pendingFocus = 'new-todo';
    update(deleteTodo(state.todos, todo.id));
  });
  return button;
}

function renderItem(todo) {
  const content = state.editingId === todo.id ? renderEditInput(todo) : renderLabel(todo);
  return el(
    'li',
    {
      class: 'todo',
      'data-testid': 'todo-item',
      'data-completed': String(todo.completed),
    },
    [renderToggle(todo), content, renderDelete(todo)],
  );
}

function renderList() {
  const items = filterTodos(state.todos, state.filter).map(renderItem);
  return el('ul', { class: 'todo-list', 'data-testid': 'todo-list' }, items);
}

function renderEmptyState() {
  return el(
    'p',
    { class: 'empty-state', 'data-testid': 'empty-state' },
    ['Your list is empty. Add a task above to get started.'],
  );
}

function renderFooter() {
  itemsLeft.textContent = itemsLeftText(countActive(state.todos));
  for (const [name, button] of Object.entries(filterButtons)) {
    button.setAttribute('aria-pressed', String(name === state.filter));
  }
  clearButton.hidden = !state.todos.some((todo) => todo.completed);
}

function findFocusTarget(key) {
  return [...document.querySelectorAll('[data-focus-key]')].find(
    (node) => node.dataset.focusKey === key,
  );
}

function render() {
  const focusKey = pendingFocus ?? document.activeElement?.dataset.focusKey;
  pendingFocus = null;

  body.replaceChildren(state.todos.length === 0 ? renderEmptyState() : renderList());
  renderFooter();

  if (focusKey) findFocusTarget(focusKey)?.focus();
  if (state.editingId !== null) {
    const input = testId('todo-edit');
    input.focus();
    input.select();
  }
}

newTodoForm.addEventListener('submit', (event) => {
  event.preventDefault();
  const todos = addTodo(state.todos, newTodoInput.value, createId());
  newTodoInput.value = '';
  update(todos);
});

for (const [name, button] of Object.entries(filterButtons)) {
  button.addEventListener('click', () => {
    state.filter = name;
    render();
  });
}

clearButton.addEventListener('click', () => {
  update(clearCompleted(state.todos));
});

render();
