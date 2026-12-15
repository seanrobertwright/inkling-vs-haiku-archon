# Inkling Todos

A small, self-contained TODO list web app. Plain HTML, CSS and JavaScript (ES modules) — no framework, no build step, no dependencies, no network requests.

## How to run

Serve the repository root with any static file server and open `/` (which serves `index.html`), e.g.:

- `npx serve .`
- `python3 -m http.server`

## How to test

`npm test` — runs the unit tests for the pure todo logic (`src/todos.js`) with Node's built-in test runner. No installed packages needed.

## Structure

- `src/todos.js` — pure functions: add, toggle, edit, delete, clear completed, filter, counter wording, and safe parsing of saved data.
- `src/app.js` — DOM rendering and event handling; persists todos to `localStorage` (`todo-app.todos.v1`).
- `test/todos.test.js` — unit tests for the logic module.

## Choices made where the work order was silent

- Todos get numeric ids allocated as max-id + 1; ids are never reused within a session.
- Editing is saved on blur as well as Enter; Escape cancels and restores the old text. Empty edit text deletes the todo (as specified).
- The selected filter is not persisted (per the work order) and defaults to All on load.
- Corrupt or malformed saved data in `localStorage` is ignored and the app starts with an empty list.
- Todo text is always rendered via `textContent`; no todo text is ever inserted as markup.
- Todos stay in insertion order; no reordering.
