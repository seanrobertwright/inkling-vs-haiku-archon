// Separates one run's requests from any others the local model server handled during it.
//
// Strata answers one request at a time here, so a request from another program makes the
// run wait. The engine logs every request's prompt size and timings. Matching those to
// the agent's own per-call log gives the time the engine spent on the run and, as the
// rest of the measured call time, how long the run was queued.
//
// Writes logs/strata/accounting.json and logs/strata/engine-excerpt.txt. metrics.mjs uses
// accounting.json when it is present. Run it after gather-logs.mjs.
//
// Usage: node harness/strata-accounting.mjs <comparison-folder> <engine-log>
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const [folder, engineLog] = process.argv.slice(2);
if (!folder || !engineLog) {
  console.error('Usage: node harness/strata-accounting.mjs <comparison-folder> <engine-log>');
  process.exit(2);
}
const base = path.resolve(folder);
const json = async (...parts) => JSON.parse(await readFile(path.join(base, ...parts), 'utf8'));
const [name] = Object.entries((await json('runs.json')).runs).find(([, run]) => run.provider === 'pi');
const { calls } = await json('logs', name, 'agent-session-summary.json');

const REQUEST = /serve: prompt (\d+) tokens = (\d+) reused \+ \d+(?: of \d+)? read in (\d+) ms \(([\d.]+) tok\/s\), (\d+) generated in (\d+) ms/;
const text = await readFile(engineLog, 'utf8');
const lines = text.slice(text.lastIndexOf('engine started')).split(/\r?\n/);
const requests = lines.filter((line) => REQUEST.test(line)).map((line) => {
  const [, prompt, reused, readMs, readSpeed, output, generateMs] = line.match(REQUEST).map(Number);
  return { prompt, reused, readMs, readSpeed, output, generateMs, engineMs: readMs + generateMs, line };
});
const promptSize = (call) => call.usage.input + call.usage.cacheRead + call.usage.cacheWrite;

const start = requests.findLastIndex((r) => r.prompt === promptSize(calls[0]) && r.reused === 0);
if (start < 0) throw new Error("The run's first request is not in the engine log.");
const during = requests.slice(start);
const own = [];
let cursor = 0;
for (const call of calls) {
  const index = during.findIndex((r, i) => i >= cursor && r.prompt === promptSize(call) && r.output === call.usage.output);
  if (index < 0) throw new Error(`No engine request matches the call with a ${promptSize(call)}-token prompt.`);
  own.push(during[index]);
  cursor = index + 1;
}
const span = during.slice(0, cursor);
const others = span.filter((r) => !own.includes(r));
const total = (items, get) => items.reduce((sum, item) => sum + get(item), 0);
const callMs = total(calls, (c) => c.durationMs);
const engineMs = total(own, (r) => r.engineMs);

const accounting = {
  run: name,
  runRequests: own.length,
  runEngineMs: engineMs,
  runCallMs: callMs,
  queuedMs: callMs - engineMs,
  otherRequests: others.length,
  otherEngineMs: total(others, (r) => r.engineMs),
  firstPrompt: { tokens: own[0].prompt, readMs: own[0].readMs, tokensPerSecond: own[0].readSpeed },
};
await writeFile(path.join(base, 'logs', 'strata', 'accounting.json'), JSON.stringify(accounting, null, 2) + '\n');

const setup = lines.filter((line) => /expert cache \d+ slots|mid-coverage expert cache|measures slow here/.test(line));
const excerpt = [
  "# From Strata's engine log: the expert-cache and drive lines from engine start, then one line per",
  '# request while the run was going. "run" marks the run\'s own requests, "other" those of another program.',
  ...setup.map((line) => line.replace(/[A-Za-z]:\\\S*/g, '<path>')),
  '',
  ...span.map((r) => `${own.includes(r) ? 'run  ' : 'other'} ${r.line}`),
].join('\n');
await writeFile(path.join(base, 'logs', 'strata', 'engine-excerpt.txt'), excerpt + '\n');
console.log(JSON.stringify(accounting, null, 1));
