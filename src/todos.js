export const ALL = 'all';
export const ACTIVE = 'active';
export const COMPLETED = 'completed';

export const FILTERS = [ALL, ACTIVE, COMPLETED];

// Ids are only ever compared against other ids in the same list, so a value
// derived from the list itself keeps every todo operation pure and testable.
function nextId(todos) {
  return todos.reduce((highest, todo) => Math.max(highest, todo.id), 0) + 1;
}

export function addTodo(todos, text) {
  const trimmed = text.trim();
  if (trimmed === '') return todos;
  return [...todos, { id: nextId(todos), text: trimmed, completed: false }];
}

export function toggleTodo(todos, id) {
  return todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo,
  );
}

export function editTodo(todos, id, text) {
  const trimmed = text.trim();
  if (trimmed === '') return deleteTodo(todos, id);
  return todos.map((todo) => (todo.id === id ? { ...todo, text: trimmed } : todo));
}

export function deleteTodo(todos, id) {
  return todos.filter((todo) => todo.id !== id);
}

export function clearCompleted(todos) {
  return todos.filter((todo) => !todo.completed);
}

export function visibleTodos(todos, filter) {
  if (filter === ACTIVE) return todos.filter((todo) => !todo.completed);
  if (filter === COMPLETED) return todos.filter((todo) => todo.completed);
  return todos;
}

export function countActive(todos) {
  return todos.filter((todo) => !todo.completed).length;
}

export function hasCompleted(todos) {
  return todos.some((todo) => todo.completed);
}

export function countLabel(activeCount) {
  return `${activeCount} item${activeCount === 1 ? '' : 's'} left`;
}
