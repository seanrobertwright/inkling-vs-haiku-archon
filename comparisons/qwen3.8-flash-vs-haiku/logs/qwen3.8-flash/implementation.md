# Implementation report — a simple TODO app

## What was asked

Work order: build a static, dependency-free TODO app at the repository root (plain
HTML/CSS/ES modules, no build, no network requests), driven through a fixed set of
`data-testid` hooks, with the todo logic in a pure module covered by `node --test`, plus
a README. The operator's own request for this run was **empty**, so the work order is the
whole of the intent; nothing had to be resolved between the two, and there were no
review findings or CI failure to judge.

Starting commit: `60fb9b1` (empty baseline). Branch: `build/round-3/qwen3.8-flash-next`.

## What was built

One commit, `7f94a36`, 10 files, 969 insertions, working tree clean.

| File | Role |
|---|---|
| `index.html` | Page shell, static controls, all static `data-testid` hooks |
| `styles.css` | All styling (system fonts, no external assets), 360px→desktop layout |
| `src/todos.js` | Pure todo logic: `addTodo`, `toggleTodo`, `editTodo`, `deleteTodo`, `clearCompleted`, `visibleTodos`, `countActive`, `countLabel`, `hasCompleted` |
| `src/storage.js` | `STORAGE_KEY`, `parseTodos`, `loadTodos`, `saveTodos` (takes a `Storage`-like object) |
| `src/main.js` | State, rendering, event delegation, focus management |
| `test/todos.test.js` | 17 tests over the pure module |
| `test/storage.test.js` | 5 tests: round-trip, missing data, corrupt data |
| `test/contract.test.js` | 4 tests guarding the `data-testid` hooks, text-only rendering, no cross-host resources |
| `package.json` | `"type": "module"`, `"test": "node --test"`, no dependencies |
| `README.md` | What it is, how to run, how to test, choices where the order was silent |

## Decisions where the order was silent (all recorded in the README)

- Adding is Enter-only (form with implicit submission); no Add button.
- Leaving an edit (click away / Tab out) commits it, in addition to Enter save and
  Escape cancel — standard for this kind of list.
- Double-click is mouse-only, so a focused todo label also opens the editor on `Enter`
  or `F2`; the order asks for full keyboard usability, so this is required, not extra.
- Todo ids are sequential integers computed inside `addTodo` — keeps every operation
  pure/deterministic and avoids `crypto.randomUUID`, which browsers restrict to secure
  contexts (the app must work on any static host).
- Corrupt saved data discards the whole list rather than repairing rows: the invariant
  says corrupt data starts the app empty.
- `empty-state` appears only when there are no todos at all; a filter matching nothing
  shows an empty list with no message.
- The counter counts active todos overall, not what the filter currently shows.
- `clear-completed` hides via the `hidden` attribute (with `[hidden]{display:none!important}`)
  so it leaves the layout and the tab order.
- Page declares an empty `data:` favicon so the browser does not request `/favicon.ico`
  and log a 404 — keeps the console clean for the acceptance check.

## Validation

Focused checks are the project's only defined commands. The project defines **no linter
and no type-checker**, so there is no such command to run; that is recorded in the README
rather than skipped silently.

1. `npm test` → **exit 0, 24 tests, 24 pass, 0 fail.** Covers add (trim, blank/whitespace
   no-op, order preserved, no mutation, `<b>hi</b>` kept literally, no id reuse), toggle,
   edit (trim, empty deletes), delete, all three filters, clear completed, counter wording
   (`0 items left` / `1 item left` / `2 items left` / `11 items left`), and the storage
   rules.
2. Browser acceptance harness (scratch, not committed, under the run's
   `.archon/scratch/implement/smoke/`): repo root served by `python -m http.server`,
   page loaded as `/` in headless Chrome driven over the DevTools protocol with Node's
   built-in `WebSocket` — no dependencies added to the project. **74 checks, 0 failures,
   0 console errors/warnings and 0 failed network requests**, covering: every numbered
   behaviour through its `data-testid` hook; markup rendered as text; reload persistence
   of text and completed state; filter resetting to All; five corrupt-storage variants
   (`not json`, truncated JSON, JSON object, array of junk, `null`) each starting empty
   with no exception; 360px viewport with a long todo → no horizontal scrolling
   (`scrollWidth` 360 ≤ 360); title/heading present; every control has an accessible name.
3. Real-input keyboard harness (same scratch dir, trusted CDP input events rather than
   synthetic DOM events): typing then Enter adds a trimmed todo and clears the input,
   blank Enter adds nothing, a genuine double-click opens `todo-edit`, Tab reaches
   `todo-toggle → todo-label → todo-delete → filter-all → filter-active →
   filter-completed` (the hidden `clear-completed` is not tabbable), Enter activates a
   focused filter, Space toggles a focused checkbox and focus is retained on it.

Both harnesses were re-run on the committed HEAD: 24/24 unit tests and 74/74 browser
checks, clean console, clean tree.

Two things worth knowing if this is re-verified in headless Chrome: `document.hasFocus()`
is false there, so programmatic `.focus()` moves `activeElement` **without** firing
`blur`/`focusout` — commit-on-blur must be exercised with trusted input events (proven:
`focusin:todo-edit, blur:todo-edit, focusout:todo-edit`, edit saved, focus restored). And
without `<link rel="icon" href="data:,">` the browser requests `/favicon.ico` and logs a
404, which would look like a console error.

## Notes

- No dependency changes: nothing installed, no lockfile exists or is needed.
- Nothing unrelated to the work order is in the commit; no scratch files were committed.
- No discoveries to record: this was a from-scratch build with no existing code, so there
  is no unrelated or out-of-scope finding to preserve.
