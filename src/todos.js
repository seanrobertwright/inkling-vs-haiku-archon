export function addTodo(todos, text) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return todos;
  const id = todos.reduce((max, t) => Math.max(max, t.id), 0) + 1;
  return [...todos, { id, text: trimmed, completed: false }];
}

export function toggleTodo(todos, id) {
  return todos.map(t => (t.id === id ? { ...t, completed: !t.completed } : t));
}

export function editTodo(todos, id, text) {
  const trimmed = String(text ?? '').trim();
  if (!trimmed) return todos.filter(t => t.id !== id);
  return todos.map(t => (t.id === id ? { ...t, text: trimmed } : t));
}

export function deleteTodo(todos, id) {
  return todos.filter(t => t.id !== id);
}

export function clearCompleted(todos) {
  return todos.filter(t => !t.completed);
}

export function filterTodos(todos, filter) {
  if (filter === 'active') return todos.filter(t => !t.completed);
  if (filter === 'completed') return todos.filter(t => t.completed);
  return todos;
}

export function counterText(activeCount) {
  return `${activeCount} item${activeCount === 1 ? '' : 's'} left`;
}

export function parseTodos(raw) {
  try {
    const data = JSON.parse(raw);
    if (!Array.isArray(data)) return [];
    const seen = new Set();
    const out = [];
    for (const item of data) {
      if (!item || typeof item !== 'object') continue;
      const text = typeof item.text === 'string' ? item.text.trim() : '';
      const id = Number.isInteger(item.id) && item.id > 0 ? item.id : null;
      if (!text || id === null || seen.has(id)) continue;
      seen.add(id);
      out.push({ id, text, completed: item.completed === true });
    }
    return out;
  } catch {
    return [];
  }
}
