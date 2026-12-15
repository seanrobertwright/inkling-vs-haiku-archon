# Work order: a simple TODO app

## Problem

This repository is empty. It needs a small, self-contained TODO list web app that a
person can open in a browser and use to keep track of tasks.

## Why it matters, and why now

This app is a reference build. It is used to judge how well a coding agent can deliver
a small product from a written work order with nobody watching. Once you declare the
work done, the app is graded by an automated browser suite that drives it through the
`data-testid` hooks listed below, and a person looks at the home screen. Nobody is
available to answer questions during the build, so make a reasonable choice wherever
this work order is silent and record it in the README.

## Desired outcome

A static web app at the repository root.

### Technology

- Plain HTML, CSS and JavaScript (ES modules). No framework and no build step.
- No runtime or development dependencies: nothing to install.
- No network requests: no CDN scripts, fonts, or images from other hosts.
- The app must work when the repository root is served by any static file server and
  the browser loads `/` (which serves `index.html`).

### Behaviour

1. **Add.** Typing in the new-todo input and pressing Enter adds a todo to the end of
   the list and clears the input. Leading and trailing whitespace is trimmed. Empty or
   whitespace-only input adds nothing.
2. **Toggle.** Each todo has a checkbox that marks it completed or active. Completed
   todos look clearly different (for example struck through and dimmed).
3. **Edit.** Double-clicking a todo's text switches it to an edit input containing the
   current text. Enter saves the trimmed text. Saving empty text deletes the todo.
   Escape cancels and keeps the old text.
4. **Delete.** Each todo has a delete button that removes it.
5. **Filter.** Three filter controls, All, Active and Completed, choose which todos
   are shown. All is selected on load.
6. **Counter.** A counter shows how many todos are still active, with exactly this
   wording: `0 items left`, `1 item left`, `2 items left`.
7. **Clear completed.** A button removes every completed todo. It is not visible when
   no todo is completed.
8. **Persistence.** Todos, with their text and completed state, survive a page reload.
   Use `localStorage`. The selected filter does not need to persist.
9. **Empty state.** When there are no todos at all, a short friendly message is shown
   in place of the list.

### Home screen

- A page title and heading, and a layout that looks finished: deliberate spacing,
  typography and colour, not browser defaults.
- Usable from 360px wide up to desktop widths without horizontal scrolling.
- Fully usable with the keyboard. Every control has an accessible name.

### DOM contract

The grading suite finds elements only by these `data-testid` values, so they must be
present exactly as written.

| `data-testid` | Element |
|---|---|
| `new-todo` | The text input for a new todo |
| `todo-list` | The container that holds the todo items |
| `todo-item` | The root element of each todo. It carries `data-completed="true"` or `data-completed="false"` |
| `todo-toggle` | The checkbox inside a todo item |
| `todo-label` | The element inside a todo item that shows its text |
| `todo-edit` | The text input inside a todo item, present only while that todo is being edited |
| `todo-delete` | The delete button inside a todo item |
| `filter-all`, `filter-active`, `filter-completed` | The three filter controls. The selected one has `aria-pressed="true"`, the others `aria-pressed="false"` |
| `items-left` | The element whose text is the counter |
| `clear-completed` | The clear-completed button |
| `empty-state` | The empty-state message, present only when there are no todos |

### Code shape

- Keep the todo logic (add, toggle, edit, delete, filter, clear completed, count) in
  pure functions in their own module, separate from the DOM code.
- Unit-test that module with Node's built-in test runner. `npm test` must run the
  tests, with a `package.json` whose test script needs no installed packages.
- A `README.md` that says what the app is, how to run it, how to test it, and any
  choices you made where this work order was silent.

## Invariants

- Nothing to install, nothing to build, no network requests.
- Todo text is always rendered as text. A todo of `<b>hi</b>` shows those literal
  characters and never becomes markup.
- Todos stay in the order they were added.
- Missing or corrupt saved data starts the app with an empty list. It never crashes it.

## Acceptance

- `npm test` exits 0, and the tests cover add, toggle, edit, delete, filter, clear
  completed and the counter wording.
- Serving the repository root and loading `/` shows the app with no errors in the
  browser console.
- Each numbered behaviour above works through the `data-testid` hooks.
- All work is committed and the working tree is clean.

## Out of scope

A backend, accounts, sync between devices, drag-to-reorder, due dates, tags, themes
or a dark-mode switch.
