# Todo List

A small, self-contained TODO list that runs in the browser. Add tasks, mark them
done, edit or delete them, filter the list, and clear what is finished. Todos are
saved in the browser, so they survive a page reload.

It is plain HTML, CSS and JavaScript (ES modules). There is no framework, no build
step, no runtime or development dependency, and no network requests.

## Run it

The page loads its code as ES modules, which browsers refuse to load from `file://`,
so serve the repository root with any static file server and open `/`. A server that
needs no install:

```sh
python -m http.server 8080
```

Then open <http://localhost:8080/>. Any other static server works the same way.

## Test it

```sh
npm test
```

This runs the unit tests in `test/` with Node's built-in test runner (`node --test`).
They cover the todo logic in `src/todos.js` (add, toggle, edit, delete, filter, clear
completed, counter wording) and the saved-data handling in `src/storage.js`. The page
itself has no automated browser test, because the app has no dependencies to install
one with.

## Layout

| Path | What it is |
|---|---|
| `index.html` | The page and its markup |
| `styles.css` | Styling, including the narrow-screen layout |
| `app.js` | DOM rendering and event handling |
| `src/todos.js` | Pure todo logic. No DOM or storage access |
| `src/storage.js` | Load and save through a Web Storage-like object |
| `test/` | Unit tests for the two modules in `src/` |

## Choices where the work order was silent

- **Storage.** Todos are stored as one JSON array under the `localStorage` key
  `todo-app.todos.v1`, each entry `{ id, text, completed }`. Saved data that is
  missing, not valid JSON, or not an array loads as an empty list. Individual entries
  that are malformed (wrong types, or blank text) are dropped and the rest are kept.
  If `localStorage` is blocked or full, the list keeps working in memory for that page
  load and is not persisted.
- **Ids.** Each todo gets `crypto.randomUUID()`, with a time-and-random fallback for
  plain-HTTP pages, where that function is not available.
- **Editing.** Double-clicking a todo's text opens the editor with the text selected,
  so typing replaces it. For keyboard users, focusing the text (Tab) and pressing
  Enter or F2 also opens it. Enter saves, Escape cancels, and clicking away (blur)
  saves. Saving only whitespace deletes the todo.
- **Adding.** Surrounding whitespace is trimmed. Whitespace-only input adds nothing and
  leaves the input as it is. Duplicate text is allowed, and there is no length limit.
  A todo added while the Active or Completed filter is selected is saved, but it is
  not shown until a filter that includes it is selected.
- **Filter.** The selected filter is not saved; the page loads with All selected.
- **Counter.** Reads `0 items left`, `1 item left`, `2 items left`, and so on.
- **Clear completed.** Hidden when no todo is completed.
- **Empty state.** When there are no todos at all, the list is replaced by a short
  message. The counter and filter controls stay visible.
- **Text safety.** Todo text is always set as plain text, so `<b>hi</b>` shows those
  characters.
- **Accessibility.** Every control has a visible or `aria-label` name. Filter buttons
  report their state with `aria-pressed`. Keyboard focus is kept on the same control
  after the list re-renders, and returns to the todo text after an edit ends.
- **Layout.** Designed from 360px wide up to desktop, with no horizontal scrolling.

## Data-testid hooks

`new-todo`, `todo-list`, `todo-item` (with `data-completed`), `todo-toggle`,
`todo-label`, `todo-edit` (only while editing), `todo-delete`, `filter-all`,
`filter-active`, `filter-completed`, `items-left`, `clear-completed`, and
`empty-state` (only when there are no todos).
