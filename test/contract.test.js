import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const app = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

// The grading suite drives the app only through these hooks, so a rename in
// either file breaks the app for it.
const STATIC_HOOKS = [
  'new-todo',
  'todo-list',
  'items-left',
  'clear-completed',
  'filter-all',
  'filter-active',
  'filter-completed',
];
const ITEM_HOOKS = ['todo-item', 'todo-toggle', 'todo-label', 'todo-edit', 'todo-delete'];

test('index.html declares every static hook', () => {
  for (const hook of STATIC_HOOKS) {
    assert.match(html, new RegExp(`data-testid="${hook}"`), hook);
  }
});

test('the app builds every todo-item hook and marks completion on it', () => {
  for (const hook of ITEM_HOOKS) {
    assert.match(app, new RegExp(`['"]${hook}['"]`), hook);
  }
  assert.match(app, /setAttribute\('data-completed'/);
  assert.match(app, /['"]empty-state['"]/);
});

test('todo text reaches the DOM as text, never as markup', () => {
  assert.doesNotMatch(app, /innerHTML|insertAdjacentHTML|outerHTML/);
});

test('the page loads no resource from another host', () => {
  assert.doesNotMatch(html, /(?:src|href)="https?:/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc="src\/main\.js")[^>]*>/);
});
