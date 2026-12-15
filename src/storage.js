// Load and save todos through a Web Storage-like object (getItem / setItem).
// Anything unreadable is treated as "no saved todos" so a bad value never stops the app.

export const STORAGE_KEY = 'todo-app.todos.v1';

export function loadTodos(storage) {
  let raw;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return [];
  }
  if (raw === null) return [];

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  return parsed
    .filter(isStoredTodo)
    .map(({ id, text, completed }) => ({ id, text, completed }));
}

export function saveTodos(storage, todos) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(todos));
  } catch {
    // Storage can be full or disabled. The list keeps working in memory for this page load.
  }
}

function isStoredTodo(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    typeof value.id === 'string' &&
    typeof value.text === 'string' &&
    value.text.trim() !== '' &&
    typeof value.completed === 'boolean'
  );
}
