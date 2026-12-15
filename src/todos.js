// Pure todo-list logic: no DOM, no storage. Every function returns a new array
// and leaves its input untouched, so callers can compare results by reference.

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
  switch (filter) {
    case 'active':
      return todos.filter((todo) => !todo.completed);
    case 'completed':
      return todos.filter((todo) => todo.completed);
    default:
      return todos;
  }
}

export function countActive(todos) {
  return todos.filter((todo) => !todo.completed).length;
}

export function hasCompleted(todos) {
  return todos.some((todo) => todo.completed);
}

export function itemsLeftText(count) {
  return `${count} ${count === 1 ? 'item' : 'items'} left`;
}
