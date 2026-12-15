# TODO list app

A small, self-contained TODO list web app: plain HTML, CSS and JavaScript (ES
modules). No framework, no build step, nothing to install, and no network
requests — everything is served from this repository.

## Features

- Add todos by typing and pressing Enter (text is trimmed; empty or
  whitespace-only input adds nothing).
- Toggle completion with each todo's checkbox; completed todos are struck
  through and dimmed.
- Double-click a todo's text to edit it. Enter saves the trimmed text;
  saving empty text deletes the todo; Escape cancels and keeps the old text.
- Delete an individual todo, or clear all completed todos at once.
- Filter the list: All (default), Active, or Completed.
- A counter shows how many todos are still active (`0 items left`,
  `1 item left`, `2 items left`, …).
- Todos and their completed state survive a page reload via `localStorage`.
  Missing or corrupt saved data starts the app with an empty list instead of
  crashing.
- Todo text is always rendered as text, so `<b>hi</b>` shows those literal
  characters and never becomes markup.

## Run it

Serve the repository root with any static file server and open `/`. For
example:

```sh
python -m http.server 8000
# then open http://localhost:8000/
```

There is no install or build step.

## Test it

The todo logic lives in pure functions in `src/todos.js`; `src/app.js` is the
thin DOM layer. The logic module is tested with Node's built-in test runner —
no packages to install:

```sh
npm test
```

Requires Node 18.13 or newer (developed and verified on Node 24).

## Choices where the work order was silent

- **Adding.** Enter in the input is the only way to add (no add button). On
  empty or whitespace-only input nothing is added and the input is left
  untouched, reading "adds nothing" literally.
- **Edit mode.** Only Enter and Escape act on the edit input; there is no
  save-on-blur. Double-clicking the todo's text (the `todo-label` element)
  starts the edit and focuses the input.
- **DOM contract strictness.** `empty-state` and `todo-edit` are created and
  removed as elements, matching the contract's "present only when/while"
  wording, so they are genuinely absent otherwise. `clear-completed` always
  exists but uses the `hidden` attribute when no todo is completed, since the
  contract does not mark it as conditional.
- **Persistence.** Saved under the key `todo-app.v1` as
  `[{ id, text, completed }, …]`. Validation is all-or-nothing: one malformed
  entry resets the whole list to empty, per "corrupt saved data starts the
  app with an empty list". The selected filter is not persisted, per the work
  order. `localStorage` access is wrapped in `try`/`catch` so a blocked or
  unavailable store degrades to a non-persistent app instead of crashing.
- **Todo ids.** `todo-<timestamp>-<counter>` keeps ids unique across reloads,
  where restored todos reuse ids saved in an earlier session.
- **Favicon.** A tiny local SVG favicon, so the browser never requests
  `/favicon.ico` (a 404 would show as a console error) and nothing is fetched
  from another host.
- **Accessibility.** Every control has an accessible name: the new-todo input
  and edit inputs use `aria-label`, checkboxes and delete buttons carry the
  todo text in their labels, and filters use `aria-pressed` to expose the
  selected state.