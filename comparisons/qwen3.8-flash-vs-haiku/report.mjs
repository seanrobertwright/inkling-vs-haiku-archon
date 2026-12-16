// Renders this comparison's report/REPORT.md. Figures come from report/metrics.json, the
// gathered logs, and the metrics.json of the two earlier comparisons.
//
// Usage: node comparisons/qwen3.8-flash-vs-haiku/report.mjs
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { mmss, n, pct, ratio, reportTables, usd } from '../../harness/report-tables.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...parts) => readFile(path.join(here, ...parts), 'utf8');
const json = async (...parts) => JSON.parse(await read(...parts));
const metrics = await json('report', 'metrics.json');
const manifest = await json('runs.json');
const first = (await json('..', '..', 'report', 'metrics.json')).runs;
const second = (await json('..', 'qwen4-vs-haiku', 'report', 'metrics.json')).runs;
const session = await json('logs', 'qwen3.8-flash', 'agent-session-summary.json');
const queue = await json('logs', 'strata', 'accounting.json');
const engine = await read('logs', 'strata', 'engine-excerpt.txt');
const { 'qwen3.8-flash': qwen, haiku } = metrics.runs;
const tables = reportTables(qwen, haiku);

const longest = session.calls.reduce((a, b) => (b.usage.output > a.usage.output ? b : a));
const [, slots, slotGib] = engine.match(/expert cache (\d+) slots, ([\d.]+) GiB/);
const root = '../../..';
const haikuRuns = [first.haiku, second.haiku, haiku];

const md = `# Qwen3.8-Flash-Next vs Claude Haiku 5.5: one Archon workflow, one work order, two TODO apps

This is the third comparison in this repository, after
[Inkling-2-mini](${root}/report/REPORT.md) and [Qwen4-35B-A3B](../../qwen4-vs-haiku/report/REPORT.md). It uses the same Archon
workflow (\`${metrics.workflow}\`), the same work order ([\`${metrics.workOrder}\`](${root}/${metrics.workOrder})) and the same grading.
Both apps here are new builds. ${qwen.label} (IQ3_S build) ran on a local GPU
(${qwen.route}). ${haiku.label} ran in the cloud
(${haiku.route}).

**Both finished in one session, both apps work, and both scored ${qwen.acceptance.passed} of ${qwen.acceptance.total}.** Each missed the
same check, colour contrast. ${haiku.label} took ${mmss(haiku.wallClockSeconds)} and cost ${usd(haiku.costUsd)}.
${qwen.label} took ${mmss(qwen.wallClockSeconds)} at no API cost, but about ${Math.round(qwen.queuedSeconds / 60)} minutes of that was spent
queueing behind another program that was using the same model. Without the queueing it
would have taken about ${Math.round(qwen.wallClockWithoutQueueSeconds / 60)} minutes.

![Both home screens side by side](screenshots/side-by-side.png)

## Headline numbers

${tables.headline}

## Home screens

Each app was loaded in headless Chromium at 1280×800 and seeded with the same five
todos, two of them completed.

| ${qwen.label} | ${haiku.label} |
|---|---|
| ![${qwen.label} home screen](screenshots/qwen3.8-flash-home.png) | ![${haiku.label} home screen](screenshots/haiku-home.png) |
| ![${qwen.label} empty state](screenshots/qwen3.8-flash-empty.png) | ![${haiku.label} empty state](screenshots/haiku-empty.png) |

At phone width (390px):

| ${qwen.label} | ${haiku.label} |
|---|---|
| <img src="screenshots/qwen3.8-flash-mobile.png" alt="${qwen.label} at phone width" width="300"> | <img src="screenshots/haiku-mobile.png" alt="${haiku.label} at phone width" width="300"> |

## Correctness

The acceptance suite ([\`harness/acceptance.mjs\`](${root}/harness/acceptance.mjs)) was held out: neither model was
given it, and neither run's transcript mentions it.

${tables.correctness}

Both apps failed \`${qwen.acceptance.failures[0].check}\`, for text that is
too faint against its background. The standard asks for a ratio of at least 4.5 to 1.

- **${qwen.label}:** the dimmed text of completed todos, at 2.6 to 1.
- **${haiku.label}:** the dimmed text of completed todos, at 2.42 to 1, and the footer's counter
  and buttons, which just miss at 4.45 to 1.

The scanner's count flatters ${qwen.label}. It cannot measure text over a gradient, which
is what ${qwen.label}'s footer sits on. Worked out from the colours in its stylesheet,
the footer's counter and unselected filters also miss at 4.27 to 1, and the hint line
under them is at 2.3 to 1.

**A fix to the suite.** The first grading gave ${haiku.label} 47, because the check that
every control has an accessible name misread a name containing a colon. The name was
there, so the check was corrected. All six apps from the three comparisons were then
graded again with the corrected suite, and no earlier score changed.

## Speed

${tables.speed}

Strata answers one request at a time. While ${qwen.label} was building, another program
on the same PC sent the model ${queue.otherRequests} requests of its own, and the run waited for each. The
engine logs every request, so the two can be separated: the model spent
${n(qwen.modelSeconds)} s on this run and ${n(Math.round(queue.otherEngineMs / 100) / 10)} s on the others. The output speed above uses only the
run's own time. The estimate without queueing is the measured time minus the queueing,
so it ignores any smaller effect of sharing the GPU's cache.

- **${qwen.label} thought hardest at the start.** Its longest response was ${n(longest.usage.output)} tokens, of
  which ${n(longest.usage.thinking)} were reasoning, and took ${mmss(longest.durationMs / 1000)} before the first file was written.
- **The first prompt took ${Math.round(queue.firstPrompt.readMs / 1000)} s to read**: ${n(queue.firstPrompt.tokens)} tokens at ${queue.firstPrompt.tokensPerSecond} tokens/s.

## Effort and tokens

${tables.tokens}

## What each model wrote

${tables.code}

How each one checked its own work before declaring it done, from the transcripts and
their own reports ([Qwen3.8](../logs/qwen3.8-flash/implementation.md), [Haiku](../logs/haiku/implementation.md)):

- **${qwen.label}** wrote ${qwen.unitTests.tests} unit tests, then two browser scripts of its own for headless Chrome:
  one for every numbered behaviour, and one that used real keyboard and mouse events. It
  took no screenshots, and did not check contrast.
- **${haiku.label}** wrote ${haiku.unitTests.tests} unit tests, ran a browser script of its own in headless Edge, and
  looked at desktop and phone screenshots. It did not check contrast either.

The apps are on their own branches:
${Object.values(manifest.runs).map((run) => `\`${run.branch}\``).join(' and ')}.

## All three comparisons

### The local models

| | ${[first.inkling, second.qwen4, qwen].map((r) => r.label).join(' | ')} |
|---|---|---|---|
${[
  ['Acceptance checks', (r) => `${r.acceptance.passed} / ${r.acceptance.total}`],
  ['What it missed', (r) => (r.acceptance.failures[0].check.startsWith('Toggle') ? 'completed todos look the same as active ones' : 'colour contrast')],
  ['Wall clock', (r) => (r.queuedSeconds ? `${mmss(r.wallClockSeconds)} (about ${mmss(r.wallClockWithoutQueueSeconds)} without queueing)` : mmss(r.wallClockSeconds))],
  ['Output speed', (r) => `${r.outputTokensPerSecond} tokens/s`],
  ['Output tokens', (r) => n(r.tokens.output)],
  ['of which reasoning', (r) => n(r.tokens.thinkingWithinOutput)],
  ['Model calls', (r) => r.modelCalls],
  ['Unit tests written', (r) => r.unitTests.tests],
  ['App code, non-blank lines', (r) => r.code.nonBlankLines.appTotal],
].map(([label, get]) => `| ${label} | ${[first.inkling, second.qwen4, qwen].map(get).join(' | ')} |`).join('\n')}

Pi ran Inkling-2-mini with thinking off and both Qwen models with thinking at \`${session.thinkingLevel}\`, as
each was set up on this PC, so this is not a like-for-like race.

### ${haiku.label}, three times

| | First | Second | Third |
|---|---|---|---|
${[
  ['Acceptance checks', (r) => `${r.acceptance.passed} / ${r.acceptance.total}`],
  ['Wall clock', (r) => mmss(r.wallClockSeconds)],
  ['Output tokens', (r) => n(r.tokens.output)],
  ['Unit tests written', (r) => r.unitTests.tests],
  ['App code, non-blank lines', (r) => r.code.nonBlankLines.appTotal],
  ['API cost', (r) => usd(r.costUsd)],
].map(([label, get]) => `| ${label} | ${haikuRuns.map(get).join(' | ')} |`).join('\n')}

The same model with the same input scored ${haikuRuns.map((r) => r.acceptance.passed).join(', ')}. A one-check gap between two models
here is therefore within what a single model varies by.

## How the comparison was run

- **Same workflow.** The bundled \`${metrics.workflow}\`: one loop node that gets up to
  ${qwen.loopIterationsAllowed} fresh sessions to build the work, commit it and declare a structured verdict.
- **Same input.** Both runs started from the same empty commit (\`${manifest.baselineBranch}\`), each in its own
  git worktree.
- **One model per run.** Each run loaded a config layer
  ([\`${manifest.runs['qwen3.8-flash'].config}\`](${root}/${manifest.runs['qwen3.8-flash'].config}), [\`${manifest.runs.haiku.config}\`](${root}/${manifest.runs.haiku.config}))
  that binds the default assistant and every Archon tier to the one model. Pi's
  extensions were off and Claude Code loaded no settings files.
- **Checked afterwards from each agent's own log.** Pi recorded ${qwen.modelCalls} calls, all to
  \`${Object.keys(qwen.modelsSeenInAgentLog).join(', ')}\`. Each one matches a request in Strata's engine log.
  Strata's counter rose by ${metrics.strata.completedRequestsDelta}: those ${queue.runRequests} and the other program's ${queue.otherRequests}. Claude Code
  recorded ${haiku.modelCalls} requests, all to \`${Object.keys(haiku.modelsSeenInAgentLog).join(', ')}\`, with no subagent turns.

## Caveats

- **The local model was shared during the run**, as described under Speed. Treat its
  times as less certain than those in the first two comparisons.
- **One run each**, apart from ${haiku.label}'s three across the comparisons.
- **The harness differs as well as the model.** Pi and Claude Code send different system
  prompts and offer different tools.
- **The local speed is for this PC as it was set up, not the model's best.** The GPU's
  expert cache held ${n(Number(slots))} slots (${slotGib} GiB), and a second local model server was loaded on the same PC.
- **An advisor tool naming a larger model was offered to ${haiku.label} and never used.** All
  billed usage is ${haiku.label}.
- **A small personal \`AGENTS.md\`** (four lines about an unrelated skill) was in
  ${qwen.label}'s system prompt and not in ${haiku.label}'s, as in the other comparisons.
- **Cost** is the figure Claude Code reported. The local run's electricity and hardware
  are not counted.

## Evidence

- [\`metrics.json\`](metrics.json): the figures in this comparison's tables.
- [\`logs/\`](../logs): each run's Archon transcript, run record, events, own report and a
  per-call summary of the agent's session log. [\`logs/strata\`](../logs/strata) has Strata's counters, the
  queue accounting and the engine's line for every request. Home paths, the machine name
  and account names are replaced with placeholders.
- [\`acceptance/\`](acceptance) and [\`unit-tests/\`](unit-tests): grading output.
- [\`screenshots/full\`](screenshots/full): the original 2× captures.

Hardware for the local run: ${metrics.strata.gpu}, serving \`${metrics.strata.model}\` through Strata.
`;

await writeFile(path.join(here, 'report', 'REPORT.md'), md);
console.log(`wrote REPORT.md (${md.split('\n').length} lines)`);
