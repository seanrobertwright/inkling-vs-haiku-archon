// Pure todo logic. Every function returns a new array and never touches the DOM
// or storage, so the rules here can be tested directly.
//
// A todo is { id: string, text: string, completed: boolean }.

/**
 * Appends a todo. Text is trimmed; empty text adds nothing and returns the
 * same array, so callers can detect a rejected add with `===`.
 */
export function addTodo(todos, rawText, id) {
  const text = rawText.trim();
  if (text === '') return todos;
  return [...todos, { id, text, completed: false }];
}

export function toggleTodo(todos, id) {
  return todos.map((todo) =>
    todo.id === id ? { ...todo, completed: !todo.completed } : todo,
  );
}

/** Saves trimmed text. Empty text deletes the todo. */
export function editTodo(todos, id, rawText) {
  const text = rawText.trim();
  if (text === '') return deleteTodo(todos, id);
  return todos.map((todo) => (todo.id === id ? { ...todo, text } : todo));
}

export function deleteTodo(todos, id) {
  return todos.filter((todo) => todo.id !== id);
}

export function clearCompleted(todos) {
  return todos.filter((todo) => !todo.completed);
}

/** `filter` is 'active', 'completed', or anything else for all todos. */
export function filterTodos(todos, filter) {
  if (filter === 'active') return todos.filter((todo) => !todo.completed);
  if (filter === 'completed') return todos.filter((todo) => todo.completed);
  return todos;
}

export function countActive(todos) {
  return todos.filter((todo) => !todo.completed).length;
}

export function formatItemsLeft(count) {
  return `${count} ${count === 1 ? 'item' : 'items'} left`;
}

/**
 * Reads the value saved in storage. Anything missing, unparseable or shaped
 * wrongly yields an empty list; malformed entries are dropped one by one.
 */
export function parseStoredTodos(raw) {
  if (typeof raw !== 'string') return [];
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.filter(isStoredTodo).map(({ id, text, completed }) => ({
    id,
    text: text.trim(),
    completed,
  }));
}

function isStoredTodo(value) {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof value.id === 'string' &&
    typeof value.text === 'string' &&
    value.text.trim() !== '' &&
    typeof value.completed === 'boolean'
  );
}
