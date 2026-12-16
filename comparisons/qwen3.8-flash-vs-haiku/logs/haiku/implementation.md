# Implementation: simple TODO app

## What changed
The repository was empty. The app is a static HTML/CSS/ES-module page with no
dependencies and no build step.

- `js/todo.js`: pure todo logic (add, toggle, edit, delete, filter, clear
  completed, count, items-left wording, defensive parsing of saved data).
- `js/app.js`: DOM rendering, events and `localStorage` persistence. Todo text
  is set with `textContent` only.
- `index.html`, `styles.css`: the page, with every `data-testid` from the
  contract, and a responsive card layout.
- `test/todo.test.js`: 16 `node:test` unit tests for the logic.
- `package.json`: `"test": "node --test"`, no dependencies.
- `README.md`: run and test instructions, and the choices made where the work
  order was silent.

## Commits
- `088a2c7` Add pure todo logic with Node unit tests
- `8edb3a1` Add the todo page, styles and README

## Deviations and choices (also in README)
- The empty state hides the `todo-list` element rather than removing it, so
  `todo-list` is always present in the DOM.
- `clear-completed` is hidden (the `hidden` attribute) when nothing is
  completed, rather than removed.
- Editing can start with double-click, or with Enter or F2 on the focused todo
  text. The work order only asked for double-click; the keyboard path keeps
  editing usable without a mouse.
- Leaving the edit field (blur) saves, as well as Enter. Escape cancels.
- The page icon is an inline data URI so the browser does not request
  `/favicon.ico` (that request produced a 404 console error during checks).

## Validation
- `npm test`: 16 of 16 pass, exit 0 (run on the committed HEAD).
- Browser behaviour, run against the served repository root in headless Edge
  with a scratch script kept outside the repository: all checks passed. The
  checks covered adding (trim, empty rejected, input cleared), markup shown as
  text, toggle and `data-completed`, counter wording, the three filters and
  `aria-pressed`, double-click editing (save, Escape cancel, empty deletes),
  Enter on the focused text starting an edit, delete, clear completed and its
  visibility, persistence across reload, corrupt storage starting empty, no
  horizontal scroll at 375px, no console errors, and no off-origin requests.
  Screenshots at 1280px and 360px looked correct.
- The browser script is not committed, so the repository has no automated
  browser test. The README says so.

## Next session
Not applicable: the work is complete in this session.
