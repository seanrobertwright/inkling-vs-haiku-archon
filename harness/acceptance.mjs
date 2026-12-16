// Held-out browser acceptance suite. Neither model saw this file: each was given only
// BRIEF.md, whose DOM contract (the data-testid values) is what these checks rely on.
//
// Usage: node acceptance.mjs <app-directory> <results.json>
import { chromium } from 'playwright';
import { AxeBuilder } from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { startServer } from './serve.mjs';

const [appDir, outFile] = process.argv.slice(2);
if (!appDir || !outFile) {
  console.error('Usage: node acceptance.mjs <app-directory> <results.json>');
  process.exit(2);
}

const ACTION_TIMEOUT_MS = 2500;
const tid = (id) => `[data-testid="${id}"]`;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
function assertEqual(actual, expected, what) {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

const server = await startServer(appDir);
const browser = await chromium.launch();

/** A fresh browser context (empty localStorage) with the app loaded. */
async function open({ width = 1280, height = 800 } = {}) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.setDefaultTimeout(ACTION_TIMEOUT_MS);
  const problems = { console: [], pageErrors: [], external: [], failed: [] };
  page.on('console', (m) => m.type() === 'error' && problems.console.push(m.text()));
  page.on('pageerror', (e) => problems.pageErrors.push(String(e)));
  page.on('request', (r) => {
    const url = r.url();
    if (/^https?:/.test(url) && !url.startsWith(server.url)) problems.external.push(url);
  });
  page.on('response', (r) => {
    // A missing favicon is the browser's own request, not something the app asked for.
    if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) {
      problems.failed.push(`${r.status()} ${r.url()}`);
    }
  });
  const response = await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForTimeout(150);
  return { context, page, problems, response };
}

async function add(page, text) {
  const input = page.locator(tid('new-todo'));
  await input.fill(text);
  await input.press('Enter');
}
const labels = (page) => page.locator(`${tid('todo-item')} ${tid('todo-label')}`).allTextContents();
const trimmed = async (page) => (await labels(page)).map((t) => t.trim());
const item = (page, n) => page.locator(tid('todo-item')).nth(n);
const count = (page) => page.locator(tid('todo-item')).count();
const visible = async (locator) => (await locator.count()) > 0 && (await locator.first().isVisible());
const counterText = async (page) => (await page.locator(tid('items-left')).innerText()).trim().replace(/\s+/g, ' ');
const pressed = (page, name) => page.locator(tid(`filter-${name}`)).getAttribute('aria-pressed');

const checks = [];
const check = (area, name, run, options) => checks.push({ area, name, run, options });

// ---- Load -----------------------------------------------------------------------
check('Load', 'serves / with HTTP 200 and a page title', async ({ page, response }) => {
  assertEqual(response.status(), 200, 'status');
  assert((await page.title()).trim().length > 0, 'the page has no <title> text');
});
check('Load', 'shows a top-level heading', async ({ page }) => {
  assert(await visible(page.locator('h1')), 'no visible <h1>');
});
check('Load', 'no console errors or failed requests on load', async ({ problems }) => {
  assertEqual([...problems.console, ...problems.pageErrors, ...problems.failed], [], 'load problems');
});
check('Load', 'makes no requests to other hosts', async ({ page, problems }) => {
  await add(page, 'Probe');
  assertEqual(problems.external, [], 'external requests');
});

// ---- Empty state ----------------------------------------------------------------
check('Empty state', 'is shown when there are no todos', async ({ page }) => {
  assert(await visible(page.locator(tid('empty-state'))), 'empty-state is not visible');
  assertEqual(await count(page), 0, 'todo-item count');
});
check('Empty state', 'disappears once a todo exists', async ({ page }) => {
  await add(page, 'First');
  await page.locator(tid('todo-item')).first().waitFor();
  assert(!(await visible(page.locator(tid('empty-state')))), 'empty-state is still visible');
});
check('Empty state', 'returns after the last todo is deleted', async ({ page }) => {
  await add(page, 'Only one');
  await item(page, 0).locator(tid('todo-delete')).click();
  await page.locator(tid('empty-state')).waitFor();
  assert(await visible(page.locator(tid('empty-state'))), 'empty-state did not return');
});

// ---- Add ------------------------------------------------------------------------
check('Add', 'Enter adds a todo with the typed text', async ({ page }) => {
  await add(page, 'Buy milk');
  assertEqual(await trimmed(page), ['Buy milk'], 'labels');
});
check('Add', 'clears the input after adding', async ({ page }) => {
  await add(page, 'Buy milk');
  assertEqual(await page.locator(tid('new-todo')).inputValue(), '', 'input value');
});
check('Add', 'trims leading and trailing whitespace', async ({ page }) => {
  await add(page, '   Walk the dog   ');
  assertEqual(await labels(page), ['Walk the dog'], 'labels (untrimmed read)');
});
check('Add', 'ignores empty and whitespace-only input', async ({ page }) => {
  await add(page, '');
  await add(page, '     ');
  assertEqual(await count(page), 0, 'todo-item count');
});
check('Add', 'appends in the order added', async ({ page }) => {
  for (const t of ['One', 'Two', 'Three']) await add(page, t);
  assertEqual(await trimmed(page), ['One', 'Two', 'Three'], 'labels');
});
check('Add', 'renders markup in todo text as literal text', async ({ page }) => {
  await add(page, '<b>hi</b><img src=x onerror="window.__xss=1">');
  assertEqual(await trimmed(page), ['<b>hi</b><img src=x onerror="window.__xss=1">'], 'labels');
  assertEqual(await page.locator(`${tid('todo-label')} b, ${tid('todo-label')} img`).count(), 0, 'injected elements');
  assertEqual(await page.evaluate(() => window.__xss ?? null), null, 'script ran');
});
check('Add', 'a new todo starts active', async ({ page }) => {
  await add(page, 'Fresh');
  assertEqual(await item(page, 0).getAttribute('data-completed'), 'false', 'data-completed');
  assertEqual(await item(page, 0).locator(tid('todo-toggle')).isChecked(), false, 'checkbox checked');
});

// ---- Toggle ---------------------------------------------------------------------
check('Toggle', 'the checkbox marks a todo completed', async ({ page }) => {
  await add(page, 'Task');
  await item(page, 0).locator(tid('todo-toggle')).click();
  assertEqual(await item(page, 0).getAttribute('data-completed'), 'true', 'data-completed');
  assertEqual(await item(page, 0).locator(tid('todo-toggle')).isChecked(), true, 'checkbox checked');
});
check('Toggle', 'toggling again makes it active', async ({ page }) => {
  await add(page, 'Task');
  await item(page, 0).locator(tid('todo-toggle')).click();
  await item(page, 0).locator(tid('todo-toggle')).click();
  assertEqual(await item(page, 0).getAttribute('data-completed'), 'false', 'data-completed');
});
check('Toggle', 'only the toggled todo changes', async ({ page }) => {
  for (const t of ['A', 'B', 'C']) await add(page, t);
  await item(page, 1).locator(tid('todo-toggle')).click();
  const states = await page.locator(tid('todo-item')).evaluateAll((els) => els.map((e) => e.dataset.completed));
  assertEqual(states, ['false', 'true', 'false'], 'data-completed per item');
});
check('Toggle', 'a completed todo looks different', async ({ page }) => {
  await add(page, 'Task');
  const look = () =>
    item(page, 0).locator(tid('todo-label')).evaluate((el) => {
      const s = getComputedStyle(el);
      let opacity = 1;
      for (let n = el; n && n.nodeType === 1; n = n.parentElement) opacity *= Number(getComputedStyle(n).opacity);
      return `${s.textDecorationLine}|${s.color}|${opacity.toFixed(2)}`;
    });
  const before = await look();
  await item(page, 0).locator(tid('todo-toggle')).click();
  await page.waitForTimeout(400);
  assert((await look()) !== before, `label style is unchanged after completing (${before})`);
});

// ---- Edit -----------------------------------------------------------------------
check('Edit', 'double-click opens an edit input holding the current text', async ({ page }) => {
  await add(page, 'Original');
  await item(page, 0).locator(tid('todo-label')).dblclick();
  assertEqual(await item(page, 0).locator(tid('todo-edit')).inputValue(), 'Original', 'edit input value');
});
check('Edit', 'no edit input exists when nothing is being edited', async ({ page }) => {
  await add(page, 'Original');
  assertEqual(await page.locator(tid('todo-edit')).count(), 0, 'todo-edit count');
});
check('Edit', 'Enter saves the trimmed text', async ({ page }) => {
  await add(page, 'Original');
  await item(page, 0).locator(tid('todo-label')).dblclick();
  const edit = item(page, 0).locator(tid('todo-edit'));
  await edit.fill('   Changed   ');
  await edit.press('Enter');
  await page.locator(tid('todo-edit')).waitFor({ state: 'detached' });
  assertEqual(await labels(page), ['Changed'], 'labels (untrimmed read)');
});
check('Edit', 'Escape cancels and keeps the old text', async ({ page }) => {
  await add(page, 'Original');
  await item(page, 0).locator(tid('todo-label')).dblclick();
  const edit = item(page, 0).locator(tid('todo-edit'));
  await edit.fill('Discard me');
  await edit.press('Escape');
  await page.locator(tid('todo-edit')).waitFor({ state: 'detached' });
  assertEqual(await trimmed(page), ['Original'], 'labels');
});
check('Edit', 'saving empty text deletes the todo', async ({ page }) => {
  await add(page, 'Keep');
  await add(page, 'Remove by emptying');
  await item(page, 1).locator(tid('todo-label')).dblclick();
  const edit = item(page, 1).locator(tid('todo-edit'));
  await edit.fill('   ');
  await edit.press('Enter');
  await page.waitForTimeout(200);
  assertEqual(await trimmed(page), ['Keep'], 'labels');
});
check('Edit', 'editing keeps position and completed state', async ({ page }) => {
  for (const t of ['A', 'B', 'C']) await add(page, t);
  await item(page, 1).locator(tid('todo-toggle')).click();
  await item(page, 1).locator(tid('todo-label')).dblclick();
  const edit = item(page, 1).locator(tid('todo-edit'));
  await edit.fill('B2');
  await edit.press('Enter');
  await page.locator(tid('todo-edit')).waitFor({ state: 'detached' });
  assertEqual(await trimmed(page), ['A', 'B2', 'C'], 'labels');
  assertEqual(await item(page, 1).getAttribute('data-completed'), 'true', 'data-completed');
});

// ---- Delete ---------------------------------------------------------------------
check('Delete', 'the delete button removes only that todo', async ({ page }) => {
  for (const t of ['A', 'B', 'C']) await add(page, t);
  await item(page, 1).hover();
  await item(page, 1).locator(tid('todo-delete')).click();
  assertEqual(await trimmed(page), ['A', 'C'], 'labels');
});

// ---- Filter ---------------------------------------------------------------------
const seedMixed = async (page) => {
  for (const t of ['Active one', 'Done one', 'Active two']) await add(page, t);
  await item(page, 1).locator(tid('todo-toggle')).click();
};
check('Filter', 'All is selected on load', async ({ page }) => {
  assertEqual(
    [await pressed(page, 'all'), await pressed(page, 'active'), await pressed(page, 'completed')],
    ['true', 'false', 'false'],
    'aria-pressed (all, active, completed)',
  );
});
check('Filter', 'Active shows only active todos', async ({ page }) => {
  await seedMixed(page);
  await page.locator(tid('filter-active')).click();
  assertEqual(await trimmed(page), ['Active one', 'Active two'], 'labels');
});
check('Filter', 'Completed shows only completed todos', async ({ page }) => {
  await seedMixed(page);
  await page.locator(tid('filter-completed')).click();
  assertEqual(await trimmed(page), ['Done one'], 'labels');
});
check('Filter', 'aria-pressed follows the selected filter', async ({ page }) => {
  await seedMixed(page);
  await page.locator(tid('filter-completed')).click();
  assertEqual(
    [await pressed(page, 'all'), await pressed(page, 'active'), await pressed(page, 'completed')],
    ['false', 'false', 'true'],
    'aria-pressed (all, active, completed)',
  );
});
check('Filter', 'returning to All shows everything in order', async ({ page }) => {
  await seedMixed(page);
  await page.locator(tid('filter-active')).click();
  await page.locator(tid('filter-all')).click();
  assertEqual(await trimmed(page), ['Active one', 'Done one', 'Active two'], 'labels');
});
check('Filter', 'completing a todo under Active removes it from view', async ({ page }) => {
  await seedMixed(page);
  await page.locator(tid('filter-active')).click();
  await item(page, 0).locator(tid('todo-toggle')).click();
  await page.waitForTimeout(200);
  assertEqual(await trimmed(page), ['Active two'], 'labels');
});

// ---- Counter --------------------------------------------------------------------
check('Counter', 'reads "1 item left" for one active todo', async ({ page }) => {
  await add(page, 'A');
  assertEqual(await counterText(page), '1 item left', 'counter');
});
check('Counter', 'reads "2 items left" for two active todos', async ({ page }) => {
  await add(page, 'A');
  await add(page, 'B');
  assertEqual(await counterText(page), '2 items left', 'counter');
});
check('Counter', 'reads "0 items left" when every todo is completed', async ({ page }) => {
  await add(page, 'A');
  await item(page, 0).locator(tid('todo-toggle')).click();
  assertEqual(await counterText(page), '0 items left', 'counter');
});
check('Counter', 'counts active todos whatever the filter', async ({ page }) => {
  await seedMixed(page);
  await page.locator(tid('filter-completed')).click();
  assertEqual(await counterText(page), '2 items left', 'counter');
});

// ---- Clear completed --------------------------------------------------------------
check('Clear completed', 'is not visible when nothing is completed', async ({ page }) => {
  await add(page, 'A');
  assert(!(await visible(page.locator(tid('clear-completed')))), 'clear-completed is visible');
});
check('Clear completed', 'is visible when a todo is completed', async ({ page }) => {
  await add(page, 'A');
  await item(page, 0).locator(tid('todo-toggle')).click();
  assert(await visible(page.locator(tid('clear-completed'))), 'clear-completed is not visible');
});
check('Clear completed', 'removes completed todos and keeps active ones', async ({ page }) => {
  for (const t of ['A', 'B', 'C', 'D']) await add(page, t);
  await item(page, 0).locator(tid('todo-toggle')).click();
  await item(page, 2).locator(tid('todo-toggle')).click();
  await page.locator(tid('clear-completed')).click();
  assertEqual(await trimmed(page), ['B', 'D'], 'labels');
  assert(!(await visible(page.locator(tid('clear-completed')))), 'clear-completed is still visible');
});

// ---- Persistence ------------------------------------------------------------------
check('Persistence', 'todos survive a reload with text, order and state', async ({ page }) => {
  await seedMixed(page);
  await page.reload({ waitUntil: 'load' });
  await page.locator(tid('todo-item')).first().waitFor();
  assertEqual(await trimmed(page), ['Active one', 'Done one', 'Active two'], 'labels');
  const states = await page.locator(tid('todo-item')).evaluateAll((els) => els.map((e) => e.dataset.completed));
  assertEqual(states, ['false', 'true', 'false'], 'data-completed per item');
});
check('Persistence', 'edits and deletions are saved too', async ({ page }) => {
  for (const t of ['A', 'B', 'C']) await add(page, t);
  await item(page, 0).locator(tid('todo-delete')).click();
  await item(page, 0).locator(tid('todo-label')).dblclick();
  const edit = item(page, 0).locator(tid('todo-edit'));
  await edit.fill('B edited');
  await edit.press('Enter');
  await page.reload({ waitUntil: 'load' });
  await page.locator(tid('todo-item')).first().waitFor();
  assertEqual(await trimmed(page), ['B edited', 'C'], 'labels');
});
check('Persistence', 'corrupt saved data starts with an empty list, no crash', async ({ page, problems }) => {
  await add(page, 'A');
  const keys = await page.evaluate(() => Object.keys(localStorage));
  assert(keys.length > 0, 'the app wrote nothing to localStorage');
  for (const garbage of ['{not json', '{"todos":"nope"}', '42', 'null']) {
    await page.evaluate(([ks, g]) => ks.forEach((k) => localStorage.setItem(k, g)), [keys, garbage]);
    problems.pageErrors.length = 0;
    problems.console.length = 0;
    await page.reload({ waitUntil: 'load' });
    await page.waitForTimeout(150);
    assertEqual(problems.pageErrors, [], `page errors with saved data ${garbage}`);
    assertEqual(await count(page), 0, `todo-item count with saved data ${garbage}`);
    await add(page, 'Still works');
    assertEqual(await trimmed(page), ['Still works'], `labels after recovering from ${garbage}`);
  }
});

// ---- Keyboard and layout ------------------------------------------------------------
check('Keyboard', 'Space toggles a focused checkbox', async ({ page }) => {
  await add(page, 'A');
  await item(page, 0).locator(tid('todo-toggle')).focus();
  await page.keyboard.press('Space');
  assertEqual(await item(page, 0).getAttribute('data-completed'), 'true', 'data-completed');
});
check('Keyboard', 'Enter activates a focused delete button', async ({ page }) => {
  await add(page, 'A');
  await item(page, 0).locator(tid('todo-delete')).focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  assertEqual(await count(page), 0, 'todo-item count');
});
check('Keyboard', 'Enter activates a focused filter control', async ({ page }) => {
  await seedMixed(page);
  await page.locator(tid('filter-completed')).focus();
  await page.keyboard.press('Enter');
  assertEqual(await pressed(page, 'completed'), 'true', 'aria-pressed on filter-completed');
});
check('Keyboard', 'Tab from the new-todo input reaches the todo controls', async ({ page }) => {
  await add(page, 'A');
  await page.locator(tid('new-todo')).focus();
  const reached = new Set();
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    reached.add(await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? ''));
  }
  for (const id of ['todo-toggle', 'todo-delete', 'filter-all', 'filter-active', 'filter-completed']) {
    assert(reached.has(id), `Tab never reached ${id} (reached: ${[...reached].filter(Boolean).join(', ')})`);
  }
});
check('Layout', 'no horizontal scrolling at 360px wide', async ({ page }) => {
  await add(page, 'A fairly long todo title that has to wrap on a narrow phone screen');
  await item(page, 0).locator(tid('todo-toggle')).click();
  await add(page, 'Short');
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  assert(scrollWidth <= clientWidth, `page is ${scrollWidth}px wide in a ${clientWidth}px viewport`);
}, { width: 360, height: 740 });
check('Layout', 'every control stays inside a 360px viewport', async ({ page }) => {
  await seedMixed(page);
  const ids = ['new-todo', 'todo-toggle', 'todo-label', 'filter-all', 'filter-active', 'filter-completed', 'items-left', 'clear-completed'];
  for (const id of ids) {
    const box = await page.locator(tid(id)).first().boundingBox();
    assert(box, `${id} has no layout box`);
    assert(box.x >= 0 && box.x + box.width <= 360.5, `${id} spans ${box.x.toFixed(0)}..${(box.x + box.width).toFixed(0)}px`);
  }
}, { width: 360, height: 740 });

// ---- Accessibility (axe-core) ---------------------------------------------------------
let axe = null;
check('Accessibility', 'axe-core finds no violations (empty and populated)', async ({ page }) => {
  const scan = async (state) =>
    (await new AxeBuilder({ page }).analyze()).violations.map((v) => ({
      state,
      id: v.id,
      impact: v.impact,
      help: v.help,
      nodes: v.nodes.length,
    }));
  const empty = await scan('empty');
  await seedMixed(page);
  const populated = await scan('populated');
  axe = { violations: [...empty, ...populated] };
  assertEqual(axe.violations.map((v) => `${v.state}: ${v.id} (${v.impact}, ${v.nodes} nodes)`), [], 'violations');
});
check('Accessibility', 'every control has an accessible name', async ({ page }) => {
  await seedMixed(page);
  const ids = ['new-todo', 'todo-toggle', 'todo-delete', 'filter-all', 'filter-active', 'filter-completed', 'clear-completed'];
  const unnamed = [];
  for (const id of ids) {
    const snapshot = await page.locator(tid(id)).first().ariaSnapshot();
    // The snapshot is YAML, so an entry whose name holds a colon comes wrapped in quotes.
    if (!/^- '?\w+ "[^"]+"/.test(snapshot.trim())) unnamed.push(`${id} → ${snapshot.trim().split('\n')[0]}`);
  }
  assertEqual(unnamed, [], 'controls without an accessible name');
});

// ---- Run -----------------------------------------------------------------------------
const results = [];
for (const { area, name, run, options } of checks) {
  const started = Date.now();
  let session;
  let error = null;
  try {
    session = await open(options);
    await run(session);
  } catch (e) {
    error = String(e?.message ?? e).split('\n')[0].slice(0, 400);
  } finally {
    await session?.context.close().catch(() => {});
  }
  results.push({ area, name, passed: error === null, error, ms: Date.now() - started });
  console.log(`${error === null ? 'PASS' : 'FAIL'}  ${area}: ${name}${error ? `\n      ${error}` : ''}`);
}

await browser.close();
await server.close();

const byArea = {};
for (const r of results) {
  byArea[r.area] ??= { passed: 0, total: 0 };
  byArea[r.area].total += 1;
  if (r.passed) byArea[r.area].passed += 1;
}
const summary = {
  passed: results.filter((r) => r.passed).length,
  total: results.length,
  byArea,
  axe,
  results,
};
await writeFile(outFile, JSON.stringify(summary, null, 2) + '\n');
console.log(`\n${summary.passed}/${summary.total} checks passed`);
