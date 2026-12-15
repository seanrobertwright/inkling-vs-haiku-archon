import {
  addTodo, toggleTodo, editTodo, deleteTodo, clearCompleted,
  filterTodos, counterText, parseTodos,
} from './todos.js';

const STORAGE_KEY = 'todo-app.todos.v1';
let todos = load();
let filter = 'all';

const newTodoInput = document.getElementById('new-todo');
const listEl = document.getElementById('todo-list');
const emptyState = document.getElementById('empty-state');
const counter = document.getElementById('items-left');
const clearBtn = document.getElementById('clear-completed');
const filterButtons = ['all', 'active', 'completed'].map(name => ({
  name,
  el: document.getElementById(`filter-${name}`),
}));

function load() {
  try {
    return parseTodos(localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch { /* storage unavailable */ }
}

function render() {
  listEl.innerHTML = '';
  const visible = filterTodos(todos, filter);
  for (const todo of visible) {
    listEl.appendChild(renderItem(todo));
  }
  emptyState.hidden = todos.length > 0;
  const active = todos.filter(t => !t.completed).length;
  counter.textContent = counterText(active);
  clearBtn.hidden = todos.every(t => !t.completed);
  for (const { name, el } of filterButtons) {
    el.setAttribute('aria-pressed', String(name === filter));
  }
}

function renderItem(todo) {
  const item = document.createElement('li');
  item.className = 'todo';
  item.dataset.testid = 'todo-item';
  item.dataset.completed = String(todo.completed);

  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'todo-check';
  checkbox.dataset.testid = 'todo-toggle';
  checkbox.checked = todo.completed;
  checkbox.setAttribute('aria-label', `Mark "${todo.text}" as ${todo.completed ? 'active' : 'completed'}`);
  checkbox.addEventListener('change', () => {
    todos = toggleTodo(todos, todo.id);
    save();
    render();
  });

  const label = document.createElement('span');
  label.className = 'todo-label';
  label.dataset.testid = 'todo-label';
  label.textContent = todo.text;
  label.title = 'Double-click to edit';
  label.addEventListener('dblclick', () => startEdit(item, todo));

  const del = document.createElement('button');
  del.type = 'button';
  del.className = 'todo-delete';
  del.dataset.testid = 'todo-delete';
  del.setAttribute('aria-label', `Delete "${todo.text}"`);
  del.textContent = '×';
  del.addEventListener('click', () => {
    todos = deleteTodo(todos, todo.id);
    save();
    render();
  });

  item.append(checkbox, label, del);
  return item;
}

function startEdit(item, todo) {
  const label = item.querySelector('[data-testid="todo-label"]');
  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'todo-edit';
  input.dataset.testid = 'todo-edit';
  input.value = todo.text;
  input.setAttribute('aria-label', 'Edit todo');
  item.replaceChild(input, label);
  input.focus();
  input.select();

  let done = false;
  const finish = (saveEdit) => {
    if (done) return;
    done = true;
    if (saveEdit) {
      todos = editTodo(todos, todo.id, input.value);
      save();
    }
    render();
  };
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') finish(true);
    else if (e.key === 'Escape') finish(false);
    e.stopPropagation();
  });
  input.addEventListener('blur', () => finish(true));
  input.addEventListener('click', (e) => e.stopPropagation());
}

newTodoInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    todos = addTodo(todos, newTodoInput.value);
    newTodoInput.value = '';
    save();
    render();
  }
});

for (const { name, el } of filterButtons) {
  el.addEventListener('click', () => {
    filter = name;
    render();
  });
}

clearBtn.addEventListener('click', () => {
  todos = clearCompleted(todos);
  save();
  render();
});

render();

document.getElementById('new-todo-form').addEventListener('submit', (e) => {
  e.preventDefault();
});
