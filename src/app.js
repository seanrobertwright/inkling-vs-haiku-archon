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
} from './todos.js';

const STORAGE_KEY = 'todo-app.v1';

let nextId = 0;

function createId() {
  // Timestamp keeps ids unique across reloads, where restored todos reuse
  // the ids saved in an earlier session.
  return `todo-${Date.now()}-${nextId++}`;
}

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function persist(todos) {
  try {
    localStorage.setItem(STORAGE_KEY, serializeTodos(todos));
  } catch {
    // Storage can throw (private browsing, blocked cookies); the app keeps
    // working in memory rather than crashing on reload-time persistence.
  }
}

const state = {
  todos: parseStoredTodos(readStored()),
  filter: 'all',
  editingId: null,
};

const newTodoInput = document.getElementById('new-todo');
const todoList = document.getElementById('todo-list');
// Created detached and inserted only while the list has no todos, so the
// element exists exactly when the DOM contract says it should.
const emptyState = document.createElement('p');
emptyState.className = 'empty-state';
emptyState.setAttribute('data-testid', 'empty-state');
emptyState.textContent = 'Nothing here yet. Add your first todo above.';
const itemsLeft = document.getElementById('items-left');
const clearCompletedButton = document.getElementById('clear-completed');
const filterButtons = [...document.querySelectorAll('[data-testid^="filter-"]')];

function buildItem(todo) {
  const item = document.createElement('li');
  item.setAttribute('data-testid', 'todo-item');
  item.dataset.completed = String(todo.completed);

  const toggle = document.createElement('input');
  toggle.type = 'checkbox';
  toggle.setAttribute('data-testid', 'todo-toggle');
  toggle.setAttribute('aria-label', `Toggle "${todo.text}"`);
  toggle.checked = todo.completed;
  toggle.addEventListener('change', () => {
    state.todos = toggleTodo(state.todos, todo.id);
    persist(state.todos);
    render();
  });

  const label = document.createElement('span');
  label.className = 'todo-label';
  label.setAttribute('data-testid', 'todo-label');
  // textContent, never innerHTML: todo text is always rendered as text.
  label.textContent = todo.text;
  label.addEventListener('dblclick', () => startEdit(todo.id));

  const deleteButton = document.createElement('button');
  deleteButton.type = 'button';
  deleteButton.className = 'todo-delete';
  deleteButton.setAttribute('data-testid', 'todo-delete');
  deleteButton.setAttribute('aria-label', `Delete "${todo.text}"`);
  deleteButton.textContent = 'Delete';
  deleteButton.addEventListener('click', () => {
    state.todos = deleteTodo(state.todos, todo.id);
    if (state.editingId === todo.id) state.editingId = null;
    persist(state.todos);
    render();
  });

  item.append(toggle, label);
  if (state.editingId === todo.id) item.append(buildEditInput(todo));
  item.append(deleteButton);
  return item;
}

function buildEditInput(todo) {
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'todo-edit';
  input.setAttribute('data-testid', 'todo-edit');
  input.setAttribute('aria-label', `Edit "${todo.text}"`);
  input.value = todo.text;
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      state.todos = editTodo(state.todos, todo.id, input.value);
      state.editingId = null;
      persist(state.todos);
      render();
    } else if (event.key === 'Escape') {
      state.editingId = null;
      render();
    }
  });
  return input;
}

function startEdit(id) {
  state.editingId = id;
  render();
  const editInput = todoList.querySelector('[data-testid="todo-edit"]');
  if (editInput) editInput.focus();
}

function render() {
  const hasTodos = state.todos.length > 0;

  if (hasTodos) {
    const visible = visibleTodos(state.todos, state.filter);
    todoList.replaceChildren(...visible.map(buildItem));
    if (emptyState.isConnected) emptyState.remove();
  } else {
    todoList.replaceChildren();
    if (!emptyState.isConnected) todoList.after(emptyState);
  }

  itemsLeft.textContent = itemsLeftText(countActive(state.todos));
  clearCompletedButton.hidden = !state.todos.some((todo) => todo.completed);
  for (const button of filterButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.testid === `filter-${state.filter}`));
  }
}

newTodoInput.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter') return;
  const text = newTodoInput.value.trim();
  if (text === '') return;
  state.todos = addTodo(state.todos, text, createId());
  newTodoInput.value = '';
  persist(state.todos);
  render();
  newTodoInput.focus();
});

clearCompletedButton.addEventListener('click', () => {
  state.todos = clearCompleted(state.todos);
  state.editingId = null;
  persist(state.todos);
  render();
});

for (const button of filterButtons) {
  button.addEventListener('click', () => {
    state.filter = button.dataset.testid.replace('filter-', '');
    render();
  });
}

render();