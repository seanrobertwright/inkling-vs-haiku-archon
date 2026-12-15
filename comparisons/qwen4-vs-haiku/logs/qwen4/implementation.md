# Implementation report — TODO app (round 2, qwen4-35b-a3b)

## What was built

First session; the repo was an empty baseline (single commit `60fb9b1`), no
prior handoff existed. Built the whole work order in one session and committed
as `3c635b7` ("Add a self-contained TODO list web app"), tree clean.

Files (all new):

- `index.html` — page shell; every `data-testid` hook from the DOM contract
  except `todo-edit`/`empty-state`, which are created/removed by JS because
  the contract marks them "present only when/while" (a static hidden element
  would still be queryable).
- `styles.css` — deliberate layout: centered 640px column, card-style items,
  completed todos struck through + dimmed, footer wraps below 480px so 360px
  widths need no horizontal scroll.
- `src/todos.js` — pure logic module: `addTodo`, `toggleTodo`, `editTodo`
  (empty text deletes), `deleteTodo`, `visibleTodos`, `clearCompleted`,
  `countActive`, `itemsLeftText`, `serializeTodos`, `parseStoredTodos`.
  No DOM, no storage, no clocks.
- `src/app.js` — thin DOM layer: state, render, event wiring, localStorage
  (key `todo-app.v1`, access wrapped in try/catch so blocked storage
  degrades to non-persistent instead of crashing). All text rendered via
  `textContent`, never `innerHTML`.
- `test/todos.test.js` — 14 tests on Node's built-in runner covering add
  (trim, empty/whitespace no-op, literal markup), toggle, edit (save/trim,
  empty deletes, unknown id), delete, all three filters, clear completed,
  counter wording (`0 items left` / `1 item left` / `2 items left`), and
  persistence round-trip + corrupt-data recovery.
- `package.json` — `"type": "module"`, `"test": "node --test"`, zero deps.
- `favicon.svg` + `<link rel="icon">` — local favicon so the browser never
  requests `/favicon.ico`; without it the console showed a 404 error, which
  the acceptance criteria forbid.
- `README.md` — what/how-to-run/how-to-test plus the recorded choices where
  the work order was silent (Enter-only add, no save-on-blur edit, hidden vs
  removed elements, all-or-nothing corrupt-data reset, id scheme,
  accessibility names).

## Validation (all on HEAD `3c635b7`, clean tree)

- `npm test` — 14/14 pass, exit 0.
- `node --check src/todos.js src/app.js` — syntax OK.
- Static server smoke: `/`, `src/app.js`, `src/todos.js`, `styles.css` all 200.
- Headless Edge + CDP harness (scratch script at
  `~/AppData/Local/Temp/cdp-check.mjs`, not committed): drove
  the app through the testids — 34/34 checks PASS, zero console/page errors.
  Covered: add/trim/whitespace no-op/input cleared, toggle + `data-completed`,
  all filters + `aria-pressed`, edit save/Escape-cancel/empty-deletes, delete,
  clear-completed hidden/visible states, `items-left` wording at 0/1/2,
  empty-state presence/absence, `<b>hi</b>` rendered literally with no
  injected markup, persistence across reload, and corrupt-storage recovery to
  an empty list without crashing.

The first harness run caught the favicon 404 (fixed) and one harness-side
assertion ordering issue (the app intentionally leaves the input untouched on
whitespace-only Enter — "adds nothing" read literally; recorded in README).

## Deviations

None from the work order. Judgment calls on silent points are recorded in
`README.md` under "Choices where the work order was silent".

## Notes for later stages

- The grading suite drives the app in a real browser; the CDP harness above
  mirrors that flow and passed. No network requests are made by the app.
- `npm test` needs Node ≥ 18.13 (verified on Node 24.22.3).