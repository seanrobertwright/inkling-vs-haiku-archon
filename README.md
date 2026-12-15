# Todo List

A small, self-contained TODO list that runs in the browser. Add tasks, mark
them done, edit or delete them, filter the list, and clear what is finished.
Tasks are saved in the browser, so they survive a page reload.

It is plain HTML, CSS and JavaScript (ES modules). There is no framework, no
build step, no runtime dependency and no network request.

## Run it

Serve the repository root with any static file server and open `/`. For
example:

```sh
npx serve .            # or
python -m http.server  # then open http://localhost:8000/
```

A server is required: browsers refuse to load the ES modules when
`index.html` is opened straight from disk (`file://`).

## Test it

```sh
npm test
```

`npm test` runs the unit tests for the todo logic with Node's built-in test
runner (`node --test`). No packages are installed. The tests live in
`test/todo.test.js` and cover add, toggle, edit, delete, filter, clear
completed, the counter wording, and the handling of missing or corrupt saved
data.

The Node tests cover the logic only. The page's behaviour (the `data-testid`
hooks, keyboard use and persistence) has no automated test in this repository.

## Layout

| Path | Purpose |
|---|---|
| `index.html` | The page, with the `data-testid` hooks the grading suite uses |
| `styles.css` | All styling, including the responsive layout |
| `js/todo.js` | Pure todo logic: no DOM, no storage. Each function returns a new list |
| `js/app.js` | DOM rendering, event handling and `localStorage` |
| `test/todo.test.js` | Unit tests for `js/todo.js` |

## Choices made where the work order was silent

- **Storage key.** Todos are saved as a JSON array under `localStorage` key
  `todo-app.todos`. Each todo is `{ id, text, completed }`.
- **Corrupt or missing data.** If the saved value is missing, is not valid
  JSON, or is not an array, the app starts with an empty list. Individual
  entries with the wrong shape are dropped and the rest are kept. Storage
  that is blocked or full is tolerated: the app keeps working for the session.
- **Ids.** Each todo gets a random id when it is added. Ids are never shown.
- **Adding.** Enter in the input adds the trimmed text. Empty or
  whitespace-only input adds nothing and leaves the input as it is. A
  successful add clears the input.
- **Editing.** Double-click the text, or focus it with the keyboard and press
  Enter or F2, to edit. Enter saves, Escape cancels, and leaving the field
  also saves. Saving empty text deletes the todo. Focus returns to the text
  after Enter or Escape.
- **Keyboard.** Every control is a native checkbox, button or text input, so
  Tab, Space and Enter work without extra code. The todo text is focusable so
  it can be edited from the keyboard.
- **Accessible names.** The checkbox is named by its todo's text, and each
  delete button is named "Delete" followed by the todo's text. The input has
  a label, and the edit input is named "Edit todo".
- **Empty state.** When there are no todos at all, the list is hidden and a
  short message is shown in its place. The footer with the counter stays
  visible.
- **Filtering with no matches.** If a filter matches nothing, the list is
  empty and no message is shown. The empty-state message is only for having
  no todos at all, as the work order specifies.
- **Clear completed.** The button is hidden, not removed, when no todo is
  completed.
- **Rendering.** Todo text is always set with `textContent`, so markup typed
  into a todo is shown as literal characters.
- **Counter wording.** `0 items left`, `1 item left`, `2 items left`, and so
  on, exactly as the work order gives.
- **Focus after toggling and deleting.** After a toggle, focus stays on that
  todo's checkbox. After a delete, focus goes to the page body because the
  control has gone.
- **Selected filter.** The filter is not saved. The page loads with "All"
  selected, as the work order says.
- **Icon.** The page icon is an inline SVG data URI, so the browser does not
  request `/favicon.ico` and no console error is logged.
- **Responsive width.** The card is up to 36rem wide and fills smaller screens.
  The footer wraps and centres on phones.

## Out of scope

As the work order specifies: no backend, accounts, sync, drag-to-reorder,
due dates, tags, themes or dark mode.
