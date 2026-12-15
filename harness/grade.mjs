// Grades every run in runs.json from its git branch: exports the branch to a scratch
// folder, runs the app's own unit tests, the held-out acceptance suite and the
// screenshot capture. The same steps, in the same order, for each model.
//
// Usage: node harness/grade.mjs [comparison-folder]      (run from the repository root)
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = process.cwd();
// The comparison's own folder: runs.json, logs/ and report/ live there. Default: the root.
const base = path.resolve(repoRoot, process.argv[2] ?? '.');
const manifest = JSON.parse(await readFile(path.join(base, 'runs.json'), 'utf8'));
const out = (...parts) => path.join(base, 'report', ...parts);
for (const dir of ['acceptance', 'unit-tests', path.join('screenshots', 'full')]) await mkdir(out(dir), { recursive: true });

for (const [name, run] of Object.entries(manifest.runs)) {
  console.log(`\n=== ${name} (${run.branch}) ===`);
  const appDir = await mkdtemp(path.join(os.tmpdir(), `todo-${name}-`));
  const tar = execFileSync('git', ['archive', '--format=tar', run.branch], { cwd: repoRoot, maxBuffer: 256 * 1024 * 1024 });
  // Extract with cwd, not -C: GNU tar reads a drive-letter path as a remote host.
  execFileSync('tar', ['-x'], { input: tar, cwd: appDir });

  // The app's own tests, exactly as its README says to run them.
  const started = Date.now();
  const unit = spawnSync('npm test', { cwd: appDir, shell: true, encoding: 'utf8' });
  const unitLog = `$ npm test   (exit ${unit.status}, ${Date.now() - started} ms)\n${unit.stdout}${unit.stderr}`;
  await writeFile(out('unit-tests', `${name}.txt`), unitLog.replaceAll(appDir, '<app>'));
  console.log(`unit tests: exit ${unit.status}`);

  const node = (script, ...args) => spawnSync(process.execPath, [path.join(here, script), ...args], { stdio: 'inherit' }).status;
  node('acceptance.mjs', appDir, out('acceptance', `${name}.json`));
  node('screenshot.mjs', appDir, out('screenshots', 'full'), name);
}
