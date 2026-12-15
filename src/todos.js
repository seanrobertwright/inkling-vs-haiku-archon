// Pure todo logic. No DOM, no storage, no clocks: every function takes its
// inputs and returns a new array (or a string/number), so the behaviour is
// testable in isolation and the DOM layer stays thin.

export function addTodo(todos, text, id) {
  const trimmed = String(text).trim();
  if (trimmed === '') return todos;
  return [...todos, { id, text: trimmed, completed: false }];
}

export function toggleTodo(todos, id) {
  return todos.map((todo) => (todo.id === id ? { ...todo, completed: !todo.completed } : todo));
}

// Saving empty text deletes the todo; otherwise the text is replaced, trimmed.
export function editTodo(todos, id, text) {
  const trimmed = String(text).trim();
  if (trimmed === '') return deleteTodo(todos, id);
  return todos.map((todo) => (todo.id === id ? { ...todo, text: trimmed } : todo));
}

export function deleteTodo(todos, id) {
  return todos.filter((todo) => todo.id !== id);
}

export function visibleTodos(todos, filter) {
  if (filter === 'active') return todos.filter((todo) => !todo.completed);
  if (filter === 'completed') return todos.filter((todo) => todo.completed);
  return todos;
}

export function clearCompleted(todos) {
  return todos.filter((todo) => !todo.completed);
}

export function countActive(todos) {
  return todos.reduce((count, todo) => count + (todo.completed ? 0 : 1), 0);
}

export function itemsLeftText(count) {
  return `${count} ${count === 1 ? 'item' : 'items'} left`;
}

export function serializeTodos(todos) {
  return JSON.stringify(todos.map(({ id, text, completed }) => ({ id, text, completed })));
}

// Any saved data that is missing, unparseable, or not shaped exactly like
// { id, text, completed } means "start with an empty list" — never a crash.
export function parseStoredTodos(raw) {
  if (typeof raw !== 'string' || raw === '') return [];
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const todos = [];
  for (const entry of parsed) {
    if (
      typeof entry !== 'object' ||
      entry === null ||
      typeof entry.id !== 'string' ||
      typeof entry.text !== 'string' ||
      typeof entry.completed !== 'boolean'
    ) {
      return [];
    }
    todos.push({ id: entry.id, text: entry.text, completed: entry.completed });
  }
  return todos;
}