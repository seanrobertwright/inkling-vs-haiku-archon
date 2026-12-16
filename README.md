# Inkling TODO

A small TODO list for a browser: type a task, press Enter, tick it off, filter the
list, clear what is done. It is a static site — plain HTML, CSS and ES modules, with
no framework, no build step, no dependencies and no network requests.

## Run it

Serve the repository root with any static file server and open it:

```sh
python3 -m http.server 8000
# then open http://127.0.0.1:8000/
```

ES modules are blocked by browsers over `file://`, so a server (any host, any port) is
required; nothing else is.

## Test it

```sh
npm test
```

That runs `node --test`, Node's built-in test runner. There is nothing to install first:
the project has no dependencies, and `npm test` works on a fresh checkout.

The tests cover the pure todo module (`src/todos.js`) — add, toggle, edit, delete,
filter, clear completed, the active count and the counter wording — the saved-data
rules (`src/storage.js`), and the `data-testid` hooks the page is driven through.

## Layout

| Path            | What lives there                                                     |
| --------------- | -------------------------------------------------------------------- |
| `index.html`    | Page structure and the static controls                                |
| `styles.css`    | All styling                                                           |
| `src/todos.js`  | Todo logic as pure functions over plain data — no DOM, no storage      |
| `src/storage.js`| Saved-data shape, parsing and read/write against a `Storage`-like API  |
| `src/main.js`   | DOM wiring: state, rendering, events                                  |
| `test/`         | Tests for the three modules plus the `data-testid` contract           |

## Choices where the brief was silent

- **Adding is Enter only.** There is no "Add" button; the input sits in a form, so
  Enter submits it. Input is trimmed, and an empty or whitespace-only entry adds nothing.
- **Leaving an edit commits it.** The brief lists Enter (save) and Escape (cancel); a
  click away or a Tab out also saves, which is what people expect from a list like this.
- **Editing has a keyboard path.** Double-click is mouse-only, so a focused todo label
  also opens the editor on `Enter` or `F2`. The page has no mouse-only operation.
- **Todo ids** are sequential integers derived from the current list, assigned in
  `addTodo`. Keeping them pure makes every todo operation testable, and it avoids
  `crypto.randomUUID`, which browsers restrict to secure contexts.
- **Corrupt saved data discards the whole list** rather than repairing rows one by one:
  a half-loaded list is indistinguishable from a bug to the user. Anything that is not
  valid JSON, not an array, or whose entries are not `{id, text, completed}` of the
  right types is treated as if nothing had been saved.
- **The empty state appears only when there are no todos at all.** A filter that matches
  nothing (Completed with nothing done, say) simply shows an empty list.
- **The counter counts active todos overall**, not the number currently on screen, and
  stays in the same place whatever the filter.
- **`clear-completed` is hidden with the `hidden` attribute** rather than a CSS class, so
  it is out of the layout and out of the tab order.
- **Saved under the key `inkling.todos`**, written on every change. Only todos persist;
  the selected filter always starts on All.
- **No favicon file.** The page declares an empty `data:` icon so the browser does not
  request `/favicon.ico` and log a 404 — the console stays clean.
- **No linter or type-checker is configured**, so there is no such command to run; the
  project defines exactly one check, `npm test`.

## Browser hooks

The page is driven through these `data-testid` values: `new-todo`, `todo-list`,
`todo-item` (carrying `data-completed="true|false"`), `todo-toggle`, `todo-label`,
`todo-edit` (only while editing), `todo-delete`, `filter-all`, `filter-active`,
`filter-completed` (the selected one has `aria-pressed="true"`), `items-left`,
`clear-completed` and `empty-state` (only when there are no todos).
