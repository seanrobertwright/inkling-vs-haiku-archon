// Pure todo-list logic. No DOM access. Every function returns a new array
// and leaves its input untouched, so callers can compare results by identity.

export const FILTERS = Object.freeze(['all', 'active', 'completed']);

export function addTodo(todos, text, id) {
  const trimmed = text.trim();
  if (trimmed === '') return todos;
  return [...todos, { id, text: trimmed, completed: false }];
}

export function toggleTodo(todos, id) {
  return todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo,
  );
}

// Saving blank text is how a todo is deleted from the edit box.
export function editTodo(todos, id, text) {
  const trimmed = text.trim();
  if (trimmed === '') return deleteTodo(todos, id);
  return todos.map((todo) =>
    todo.id === id ? { ...todo, text: trimmed } : todo,
  );
}

export function deleteTodo(todos, id) {
  return todos.filter((todo) => todo.id !== id);
}

export function filterTodos(todos, filter) {
  switch (filter) {
    case 'all':
      return todos.slice();
    case 'active':
      return todos.filter((todo) => !todo.completed);
    case 'completed':
      return todos.filter((todo) => todo.completed);
    default:
      throw new RangeError(`Unknown filter: ${filter}`);
  }
}

export function clearCompleted(todos) {
  return todos.filter((todo) => !todo.completed);
}

export function countActive(todos) {
  return todos.filter((todo) => !todo.completed).length;
}

export function itemsLeftText(count) {
  return `${count} ${count === 1 ? 'item' : 'items'} left`;
}

// Anything that is not a well-formed list of todos counts as no saved data.
// The whole payload is rejected rather than salvaging the valid entries.
export function parseTodos(raw) {
  if (typeof raw !== 'string') return [];
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data) || !data.every(isStoredTodo)) return [];
  if (new Set(data.map((todo) => todo.id)).size !== data.length) return [];
  return data.map(({ id, text, completed }) => ({ id, text, completed }));
}

function isStoredTodo(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof value.id === 'string' &&
    value.id !== '' &&
    typeof value.text === 'string' &&
    value.text.trim() !== '' &&
    typeof value.completed === 'boolean'
  );
}
