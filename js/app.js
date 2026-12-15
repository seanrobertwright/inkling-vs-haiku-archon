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
} from './todo.js';

const STORAGE_KEY = 'todo-app.todos';

const form = document.querySelector('#new-todo-form');
const newTodoInput = document.querySelector('[data-testid="new-todo"]');
const list = document.querySelector('[data-testid="todo-list"]');
const emptyState = document.querySelector('[data-testid="empty-state"]');
const itemsLeft = document.querySelector('[data-testid="items-left"]');
const clearButton = document.querySelector('[data-testid="clear-completed"]');
const filterButtons = new Map(
  ['all', 'active', 'completed'].map((name) => [
    name,
    document.querySelector(`[data-testid="filter-${name}"]`),
  ]),
);

const state = {
  todos: loadTodos(),
  filter: 'all',
  editingId: null,
};

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const todos = addTodo(state.todos, newTodoInput.value, newId());
  if (todos === state.todos) return;
  state.todos = todos;
  newTodoInput.value = '';
  commit();
});

for (const [name, button] of filterButtons) {
  button.addEventListener('click', () => {
    state.filter = name;
    render();
  });
}

clearButton.addEventListener('click', () => {
  state.todos = clearCompleted(state.todos);
  commit();
});

list.addEventListener('click', (event) => {
  const item = event.target.closest('[data-testid="todo-item"]');
  if (!item) return;
  const { id } = item.dataset;
  if (event.target.matches('[data-testid="todo-toggle"]')) {
    state.todos = toggleTodo(state.todos, id);
    commit();
  } else if (event.target.matches('[data-testid="todo-delete"]')) {
    state.todos = deleteTodo(state.todos, id);
    commit();
  }
});

list.addEventListener('dblclick', (event) => {
  const label = event.target.closest('[data-testid="todo-label"]');
  if (label) startEdit(label.closest('[data-testid="todo-item"]').dataset.id);
});

list.addEventListener('keydown', (event) => {
  if (!event.target.matches('[data-testid="todo-label"]')) return;
  if (event.key === 'Enter' || event.key === 'F2') {
    event.preventDefault();
    startEdit(event.target.closest('[data-testid="todo-item"]').dataset.id);
  }
});

render();

function loadTodos() {
  try {
    return parseStoredTodos(localStorage.getItem(STORAGE_KEY));
  } catch {
    // Storage can be blocked by the browser; the app then works for this session only.
    return [];
  }
}

function saveTodos() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.todos));
  } catch {
    // Storage can be full or blocked; keep the in-memory list usable.
  }
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function commit() {
  saveTodos();
  render();
}

function startEdit(id) {
  state.editingId = id;
  render(null);
  const input = list.querySelector('[data-testid="todo-edit"]');
  input.focus();
  input.select();
}

/**
 * `how` is 'save' (Enter), 'cancel' (Escape) or 'blur' (focus left the field).
 * Enter and Escape return focus to the label; a blur must not steal focus back.
 */
function finishEdit(id, text, how) {
  state.editingId = null;
  if (how === 'cancel') {
    render(`${id}:label`);
    return;
  }
  state.todos = editTodo(state.todos, id, text);
  saveTodos();
  render(how === 'save' ? `${id}:label` : null);
}

/** Rebuilds the whole view from state. `focusKey` names the control to focus afterwards. */
function render(focusKey = focusedItemKey()) {
  const { todos, filter, editingId } = state;

  list.replaceChildren(
    ...filterTodos(todos, filter).map((todo) =>
      todo.id === editingId ? renderEditItem(todo) : renderItem(todo),
    ),
  );
  list.hidden = todos.length === 0;
  emptyState.hidden = todos.length !== 0;

  itemsLeft.textContent = formatItemsLeft(countActive(todos));
  clearButton.hidden = !todos.some((todo) => todo.completed);

  for (const [name, button] of filterButtons) {
    button.setAttribute('aria-pressed', String(name === filter));
  }

  if (focusKey) {
    const target = [...list.querySelectorAll('[data-focus-key]')].find(
      (el) => el.dataset.focusKey === focusKey,
    );
    target?.focus();
  }
}

function focusedItemKey() {
  const active = document.activeElement;
  if (!active || !list.contains(active)) return null;
  return active.dataset.focusKey ?? null;
}

function renderItem(todo) {
  const item = el('li', {
    class: todo.completed ? 'todo-item is-completed' : 'todo-item',
    'data-testid': 'todo-item',
    'data-id': todo.id,
    'data-completed': String(todo.completed),
  });

  const toggle = el('input', {
    type: 'checkbox',
    class: 'todo-toggle',
    'data-testid': 'todo-toggle',
    'data-focus-key': `${todo.id}:toggle`,
    'aria-label': `Completed: ${todo.text}`,
  });
  toggle.checked = todo.completed;

  const label = el(
    'span',
    {
      class: 'todo-label',
      'data-testid': 'todo-label',
      'data-focus-key': `${todo.id}:label`,
      tabindex: '0',
      title: 'Double-click or press Enter to edit',
    },
    todo.text,
  );

  const remove = el(
    'button',
    {
      type: 'button',
      class: 'todo-delete',
      'data-testid': 'todo-delete',
      'data-focus-key': `${todo.id}:delete`,
      'aria-label': `Delete ${todo.text}`,
    },
    '×',
  );

  item.append(toggle, label, remove);
  return item;
}

function renderEditItem(todo) {
  const item = el('li', {
    class: 'todo-item is-editing',
    'data-testid': 'todo-item',
    'data-id': todo.id,
    'data-completed': String(todo.completed),
  });

  const input = el('input', {
    type: 'text',
    class: 'todo-edit',
    'data-testid': 'todo-edit',
    'aria-label': 'Edit todo',
  });
  input.value = todo.text;

  let settled = false;
  const settle = (how) => {
    settled = true;
    finishEdit(todo.id, input.value, how);
  };
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      settle('save');
    } else if (event.key === 'Escape') {
      event.preventDefault();
      settle('cancel');
    }
  });
  input.addEventListener('blur', () => {
    if (!settled && state.editingId === todo.id) settle('blur');
  });

  item.append(input);
  return item;
}

function el(tag, attributes = {}, text) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    node.setAttribute(name, value);
  }
  if (text !== undefined) node.textContent = text;
  return node;
}
