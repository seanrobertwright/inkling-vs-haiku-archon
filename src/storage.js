export const STORAGE_KEY = 'inkling.todos';

function isValidTodo(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Number.isInteger(value.id) &&
    value.id > 0 &&
    typeof value.text === 'string' &&
    value.text !== '' &&
    typeof value.completed === 'boolean'
  );
}

// Saved data that does not match the shape this app writes is treated as absent:
// a half-loaded list would be indistinguishable from a bug to the user.
export function parseTodos(raw) {
  if (typeof raw !== 'string') return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed) || !parsed.every(isValidTodo)) return [];
  return parsed;
}

export function loadTodos(storage) {
  return parseTodos(storage.getItem(STORAGE_KEY));
}

export function saveTodos(storage, todos) {
  storage.setItem(STORAGE_KEY, JSON.stringify(todos));
}
