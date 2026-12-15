// Captures the home screen of one built app: empty, populated (desktop) and populated
// (phone width). The same seed data and viewports are used for every app.
//
// Usage: node screenshot.mjs <app-directory> <output-directory> <name>
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { startServer } from './serve.mjs';

const [appDir, outDir, name] = process.argv.slice(2);
if (!appDir || !outDir || !name) {
  console.error('Usage: node screenshot.mjs <app-directory> <output-directory> <name>');
  process.exit(2);
}

const SEED = [
  { text: 'Run both models through the same Archon workflow', done: true },
  { text: 'Grade each app with the acceptance suite', done: true },
  { text: 'Capture the home screens', done: false },
  { text: 'Write up the comparison', done: false },
  { text: 'Post it to Dynamous', done: false },
];

await mkdir(outDir, { recursive: true });
const server = await startServer(appDir);
const browser = await chromium.launch();
const notes = [];

/** Finds the contract element, or a plain fallback so a non-conforming app still gets a picture. */
async function pick(scope, testid, fallback) {
  const exact = scope.locator(`[data-testid="${testid}"]`);
  if ((await exact.count()) > 0) return exact;
  notes.push(`${testid} not found, used fallback selector ${fallback}`);
  return scope.locator(fallback);
}

async function seed(page) {
  const input = (await pick(page, 'new-todo', 'input[type="text"], input:not([type])')).first();
  for (const { text } of SEED) {
    await input.fill(text);
    await input.press('Enter');
  }
  const toggles = await pick(page, 'todo-toggle', 'input[type="checkbox"]');
  for (const [i, { done }] of SEED.entries()) {
    if (done) await toggles.nth(i).click();
  }
  await page.locator('body').click({ position: { x: 2, y: 2 } });
  await page.mouse.move(0, 0);
  await page.waitForTimeout(500);
}

async function shoot(file, viewport, populate) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  await page.goto(server.url, { waitUntil: 'load' });
  await page.waitForTimeout(300);
  try {
    if (populate) await seed(page);
  } catch (e) {
    notes.push(`${file}: seeding failed: ${String(e.message).split('\n')[0]}`);
  }
  await page.screenshot({ path: path.join(outDir, file) });
  await context.close();
  console.log(`wrote ${file}`);
}

await shoot(`${name}-empty.png`, { width: 1280, height: 800 }, false);
await shoot(`${name}-home.png`, { width: 1280, height: 800 }, true);
await shoot(`${name}-mobile.png`, { width: 390, height: 780 }, true);

await browser.close();
await server.close();
await writeFile(path.join(outDir, `${name}-notes.json`), JSON.stringify({ seed: SEED, notes: [...new Set(notes)] }, null, 2) + '\n');
