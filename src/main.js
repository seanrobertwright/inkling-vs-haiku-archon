import {
  ALL,
  ACTIVE,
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
} from './todos.js';
import { loadTodos, saveTodos } from './storage.js';

const els = {
  form: document.querySelector('.new-todo-form'),
  newTodo: document.querySelector('[data-testid="new-todo"]'),
  listArea: document.getElementById('list-area'),
  list: document.querySelector('[data-testid="todo-list"]'),
  counter: document.querySelector('[data-testid="items-left"]'),
  clearCompleted: document.querySelector('[data-testid="clear-completed"]'),
  filterAll: document.querySelector('[data-testid="filter-all"]'),
  filterActive: document.querySelector('[data-testid="filter-active"]'),
  filterCompleted: document.querySelector('[data-testid="filter-completed"]'),
};

const filterButtons = new Map([
  [els.filterAll, ALL],
  [els.filterActive, ACTIVE],
  [els.filterCompleted, COMPLETED],
]);

const EMPTY_MESSAGE = 'Nothing on the list yet. Add your first todo above.';

let todos = loadTodos(window.localStorage);
let filter = ALL;
let editingId = null;

function persist() {
  saveTodos(window.localStorage, todos);
}

function itemIdOf(element) {
  return Number(element.closest('[data-item-id]').getAttribute('data-item-id'));
}

function createItem(todo) {
  const item = document.createElement('li');
  item.className = 'todo-item';
  item.setAttribute('data-testid', 'todo-item');
  item.setAttribute('data-item-id', String(todo.id));
  item.setAttribute('data-completed', String(todo.completed));

  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.className = 'todo-toggle';
  toggle.setAttribute('data-testid', 'todo-toggle');
  toggle.checked = todo.completed;
  toggle.setAttribute('aria-label', `Mark "${todo.text}" as ${todo.completed ? 'active' : 'completed'}`);
  item.append(toggle);

  if (editingId === todo.id) {
    const edit = document.createElement('input');
    edit.type = 'text';
    edit.className = 'todo-edit';
    edit.setAttribute('data-testid', 'todo-edit');
    edit.setAttribute('aria-label', 'Edit todo text');
    edit.value = todo.text;
    item.append(edit);
  } else {
    const label = document.createElement('span');
    label.className = 'todo-label';
    label.setAttribute('data-testid', 'todo-label');
    label.setAttribute('tabindex', '0');
    label.textContent = todo.text;
    item.append(label);
  }

  const remove = document.createElement('button');
  remove.type = 'button';
  remove.className = 'todo-delete';
  remove.setAttribute('data-testid', 'todo-delete');
  remove.setAttribute('aria-label', `Delete "${todo.text}"`);
  remove.textContent = '×';
  item.append(remove);

  return item;
}

function focusPoint(element) {
  if (!element || element === document.body) return null;
  const testid = element.getAttribute('data-testid');
  if (!testid) return null;
  const item = element.closest('[data-item-id]');
  return { testid, itemId: item ? item.getAttribute('data-item-id') : null };
}

function restoreFocus(point) {
  if (!point) return;
  const scope = point.itemId ? document.querySelector(`[data-item-id="${point.itemId}"]`) : document;
  const target = scope && scope.querySelector(`[data-testid="${point.testid}"]`);
  if (target) target.focus();
}

function render(focusOverride) {
  const focused = focusPoint(document.activeElement);
  els.list.replaceChildren(...visibleTodos(todos, filter).map(createItem));

  const emptyState = els.listArea.querySelector('[data-testid="empty-state"]');
  if (todos.length === 0 && !emptyState) {
    const message = document.createElement('p');
    message.className = 'empty-state';
    message.setAttribute('data-testid', 'empty-state');
    message.textContent = EMPTY_MESSAGE;
    els.listArea.prepend(message);
  } else if (todos.length > 0 && emptyState) {
    emptyState.remove();
  }

  els.counter.textContent = countLabel(countActive(todos));
  els.clearCompleted.hidden = !hasCompleted(todos);

  for (const [button, name] of filterButtons) {
    button.setAttribute('aria-pressed', String(name === filter));
  }

  if (editingId !== null) {
    const edit = els.list.querySelector('[data-testid="todo-edit"]');
    if (edit) {
      edit.focus();
      edit.setSelectionRange(edit.value.length, edit.value.length);
    }
    return;
  }

  restoreFocus(focusOverride ?? focused);
}

function startEdit(id) {
  editingId = id;
  render();
}

function finishEdit(id, value) {
  todos = editTodo(todos, id, value);
  editingId = null;
  persist();
  render({ testid: 'todo-label', itemId: String(id) });
}

function cancelEdit(id) {
  editingId = null;
  render({ testid: 'todo-label', itemId: String(id) });
}

function removeTodo(id) {
  const shown = visibleTodos(todos, filter);
  const position = shown.findIndex((todo) => todo.id === id);
  todos = deleteTodo(todos, id);
  const survivors = visibleTodos(todos, filter);
  const next = survivors[position] ?? survivors[position - 1];
  persist();
  render(next ? { testid: 'todo-delete', itemId: String(next.id) } : null);
}

els.form.addEventListener('submit', (event) => {
  event.preventDefault();
  const added = addTodo(todos, els.newTodo.value);
  // addTodo hands back the same list when the input is blank.
  if (added === todos) return;
  todos = added;
  els.newTodo.value = '';
  persist();
  render();
});

els.list.addEventListener('change', (event) => {
  if (!event.target.matches('[data-testid="todo-toggle"]')) return;
  const id = itemIdOf(event.target);
  todos = toggleTodo(todos, id);
  persist();
  render();
});

els.list.addEventListener('dblclick', (event) => {
  const label = event.target.closest('[data-testid="todo-label"]');
  if (!label) return;
  startEdit(itemIdOf(label));
});

els.list.addEventListener('click', (event) => {
  const button = event.target.closest('[data-testid="todo-delete"]');
  if (button) removeTodo(itemIdOf(button));
});

els.list.addEventListener('keydown', (event) => {
  if (event.target.matches('[data-testid="todo-edit"]')) {
    const id = itemIdOf(event.target);
    if (event.key === 'Enter') {
      event.preventDefault();
      finishEdit(id, event.target.value);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      cancelEdit(id);
    }
    return;
  }
  const label = event.target.closest('[data-testid="todo-label"]');
  if (label && (event.key === 'Enter' || event.key === 'F2')) {
    event.preventDefault();
    startEdit(itemIdOf(label));
  }
});

// Clicking away or tabbing out commits the edit; Enter and Escape have already
// cleared editingId, which stops this handler from committing a second time.
els.list.addEventListener('focusout', (event) => {
  if (!event.target.matches('[data-testid="todo-edit"]')) return;
  const id = itemIdOf(event.target);
  if (editingId !== id) return;
  finishEdit(id, event.target.value);
});

for (const [button, name] of filterButtons) {
  button.addEventListener('click', () => {
    filter = name;
    render();
  });
}

els.clearCompleted.addEventListener('click', () => {
  todos = clearCompleted(todos);
  persist();
  render();
});

render();
