# Todo List

A small, self-contained TODO list that runs in the browser. Add tasks, mark them
done, edit or delete them, filter the list, and clear what is finished. Your list
is saved in the browser, so it is still there after a reload.

It is plain HTML, CSS and JavaScript (ES modules). There is no framework, no build
step, no runtime or development dependencies, and no network requests.

## Run it

Serve the repository root with any static file server and open `/`. For example:

```sh
python -m http.server 8000
# then open http://localhost:8000/
```

Opening `index.html` directly from disk also works in most browsers, but serving it
is the supported way to run it.

## Test it

```sh
npm test
```

The tests use Node's built-in test runner (`node --test`) and cover the todo logic in
`js/todo.js`: add, toggle, edit, delete, filter, clear completed, the counter wording,
and parsing of saved data. Nothing needs to be installed. It was tested with Node 24.

## Layout

| Path | What it is |
|---|---|
| `index.html` | The page and its markup, including the `data-testid` hooks |
| `css/styles.css` | Styling, including the layout for narrow screens |
| `js/todo.js` | Pure todo logic with no DOM access, and the unit-tested module |
| `js/app.js` | Renders the list, handles input, and saves to `localStorage` |
| `test/todo.test.js` | Unit tests for `js/todo.js` |

## Choices where the brief was silent

- **Storage.** Todos are stored as a JSON array under the `localStorage` key
  `todo-app.todos`. Each entry holds `id`, `text` and `completed`. The selected filter
  is not saved, so the app opens on **All**.
- **Corrupt data.** If the saved value is missing, is not valid JSON, has the wrong
  shape, or repeats an id, the whole value is ignored and the app starts with an empty
  list. Valid entries are not salvaged from a damaged list. If `localStorage` cannot be
  read or written, the app runs in memory and does not crash.
- **Trimming.** Leading and trailing whitespace is removed from new and edited text.
  Text that is empty after trimming is rejected when adding and deletes the todo when
  editing.
- **Editing.** Double-clicking a todo's text, or focusing it and pressing Enter, opens
  the edit box. Enter saves. Escape cancels and keeps the old text. Clicking elsewhere
  (losing focus) also saves, the same as Enter. Only one todo can be edited at a time.
- **Keyboard.** The text of each todo is focusable, so the edit box can be opened from
  the keyboard. Focus stays on the control you used after a change, and after deleting a
  todo it moves to the new-todo input.
- **Accessible names.** A todo's checkbox is named after its text, and its delete
  button is named `Delete <text>`. The new-todo input and the edit box have their own
  labels.
- **Counter.** The counter always counts all active todos, whichever filter is
  selected. It reads `0 items left`, `1 item left` or `N items left`.
- **Clear completed.** The button is hidden, not just disabled, when no todo is
  completed.
- **Empty state.** When there are no todos at all, the list is replaced by a short
  message. A filter that matches nothing shows an empty list rather than this message.
  The filter bar and counter stay visible in both cases.
- **Ids.** Todo ids are generated in the browser from the time and a random value.
  They are only used to find a todo in the list and are never shown.
- **Favicon.** The page declares an empty data-URI icon, so browsers do not request
  `/favicon.ico` and log a 404 in the console.
- **Rendering.** Todo text is always inserted as text, never as HTML. A todo of
  `<b>hi</b>` shows those literal characters.
- **Layout.** The page is one centred column up to 36rem wide. It uses the system font
  and no web fonts, and it wraps down to 360px without horizontal scrolling.
