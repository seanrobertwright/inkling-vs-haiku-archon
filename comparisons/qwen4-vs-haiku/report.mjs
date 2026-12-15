// Renders this comparison's report/REPORT.md. Figures come from report/metrics.json, the
// gathered logs, and the first comparison's metrics.json at the repository root.
//
// Usage: node comparisons/qwen4-vs-haiku/report.mjs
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
const session = await json('logs', 'qwen4', 'agent-session-summary.json');
const engine = await read('logs', 'strata', 'engine-excerpt.txt');
const { qwen4: qwen, haiku } = metrics.runs;
const tables = reportTables(qwen, haiku);

const longest = session.calls.reduce((a, b) => (b.durationMs > a.durationMs ? b : a));
const [, slots, allSlots] = engine.match(/expert cache \((\d+) of (\d+) slots/);
const [, firstTokens, firstMs, firstSpeed] = engine.match(/prompt (\d+) tokens = 0 reused .*? in (\d+) ms \(([\d.]+) tok\/s\)/);
const [, driveRate] = engine.match(/measures slow here \((\d+) rows\/s/);
const failure = qwen.acceptance.failures[0];
const root = '../../..';

const md = `# Qwen4-35B-A3B vs Claude Haiku 5.5: one Archon workflow, one work order, two TODO apps

This is the second comparison in this repository. It repeats the
[first one](${root}/report/REPORT.md) with a different local model: same Archon workflow
(\`${metrics.workflow}\`), same work order ([\`${metrics.workOrder}\`](${root}/${metrics.workOrder})), same grading. Both apps
here are new builds, ${haiku.label}'s included. ${qwen.label} ran on a local GPU
(${qwen.route}). ${haiku.label} ran in the cloud
(${haiku.route}).

**Both finished in one session and every function works in both apps, but ${qwen.label}'s
list is visibly unstyled.** ${haiku.label} passed ${haiku.acceptance.passed} of ${haiku.acceptance.total} held-out browser checks in
${mmss(haiku.wallClockSeconds)} for ${usd(haiku.costUsd)}. ${qwen.label} passed ${qwen.acceptance.passed} of ${qwen.acceptance.total} in ${mmss(qwen.wallClockSeconds)}, at no
API cost.

![Both home screens side by side](screenshots/side-by-side.png)

## Headline numbers

${tables.headline}

## Home screens

Each app was loaded in headless Chromium at 1280×800 and seeded with the same five
todos, two of them completed.

| ${qwen.label} | ${haiku.label} |
|---|---|
| ![${qwen.label} home screen](screenshots/qwen4-home.png) | ![${haiku.label} home screen](screenshots/haiku-home.png) |
| ![${qwen.label} empty state](screenshots/qwen4-empty.png) | ![${haiku.label} empty state](screenshots/haiku-empty.png) |

At phone width (390px):

| ${qwen.label} | ${haiku.label} |
|---|---|
| <img src="screenshots/qwen4-mobile.png" alt="${qwen.label} at phone width" width="300"> | <img src="screenshots/haiku-mobile.png" alt="${haiku.label} at phone width" width="300"> |

## Correctness

The acceptance suite ([\`harness/acceptance.mjs\`](${root}/harness/acceptance.mjs)) is the one used in the
first comparison. It was held out: neither model was given it, and neither run's
transcript mentions it.

${tables.correctness}

### The one miss is a bigger bug than one check suggests

${qwen.label} failed \`${failure.check}\`. Its stylesheet styles each row
through a \`.todo-item\` class, but its JavaScript never puts that class on the rows, so
none of those rules apply. Completed todos are not struck through or dimmed, and each
Delete button sits directly against the text instead of at the end of the row.

Adding the class in a scratch copy fixed that check but made another one fail: the
dimmed text then has too little contrast. The score would still have been ${qwen.acceptance.passed} of ${qwen.acceptance.total}.

${qwen.label}'s own report says completed todos are "struck through + dimmed". Its tests could
not have shown otherwise, because none of them looked at appearance.

## Speed

${tables.speed}

The two models wrote almost the same amount (${n(qwen.tokens.output)} and ${n(haiku.tokens.output)} output tokens), so the
${ratio(qwen.wallClockSeconds, haiku.wallClockSeconds)}× difference in run time is nearly all model speed. Two things stood out in
the local run:

- **One response took ${mmss(longest.durationMs / 1000)}**, ${pct(longest.durationMs / 1000, qwen.wallClockSeconds)} of the whole run. It was ${n(longest.usage.output)} tokens, of which
  ${n(longest.usage.thinking)} were reasoning, before the first file was written.
- **The first prompt took ${Math.round(firstMs / 1000)} s to read**: ${n(Number(firstTokens))} tokens at ${firstSpeed} tokens/s. Later prompts
  reused most of what had already been read.

## Effort and tokens

${tables.tokens}

${qwen.label}'s failed tool call was its final answer, rejected once for a malformed field and then
resubmitted. ${haiku.label}'s two were attempts to open its screenshots at a wrong path.

## What each model wrote

${tables.code}

How each one checked its own work before declaring it done, from the transcripts and
their own reports ([Qwen4](../logs/qwen4/implementation.md), [Haiku](../logs/haiku/implementation.md)):

- **${qwen.label}** ran its unit tests, then wrote a script that drove the app in headless
  Edge through the \`data-testid\` hooks. That caught a missing favicon, which it fixed.
  The script checked behaviour only, so the unstyled rows went unnoticed.
- **${haiku.label}** ran its unit tests and drove the app in headless Chrome with a script of its
  own. It also took desktop and phone screenshots and looked at them.

The apps are on their own branches:
${Object.values(manifest.runs).map((run) => `\`${run.branch}\``).join(' and ')}.

## Next to the first comparison

| | Inkling-2-mini | ${qwen.label} | ${haiku.label}, first run | ${haiku.label}, this run |
|---|---|---|---|---|
${[
  ['Acceptance checks', (r) => `${r.acceptance.passed} / ${r.acceptance.total}`],
  ['Wall clock', (r) => mmss(r.wallClockSeconds)],
  ['Output speed', (r) => `${r.outputTokensPerSecond} tokens/s`],
  ['Output tokens', (r) => n(r.tokens.output)],
  ['of which reasoning', (r) => n(r.tokens.thinkingWithinOutput)],
  ['Model calls', (r) => r.modelCalls],
  ['Unit tests written', (r) => r.unitTests.tests],
  ['API cost', (r) => usd(r.costUsd)],
].map(([label, get]) => `| ${label} | ${[first.inkling, qwen, first.haiku, haiku].map(get).join(' | ')} |`).join('\n')}

Inkling-2-mini and ${qwen.label} are not a like-for-like pair: Pi ran Inkling with thinking
off and ${qwen.label} with thinking at \`${session.thinkingLevel}\`, as each was set up on this PC.

## How the comparison was run

- **Same workflow.** The bundled \`${metrics.workflow}\`: one loop node that gets up to
  ${qwen.loopIterationsAllowed} fresh sessions to build the work, commit it and declare a structured verdict.
- **Same input.** Both runs started from the same empty commit (\`${manifest.baselineBranch}\`), each in its own
  git worktree.
- **One model per run.** Each run loaded a config layer
  ([\`${manifest.runs.qwen4.config}\`](${root}/${manifest.runs.qwen4.config}), [\`${manifest.runs.haiku.config}\`](${root}/${manifest.runs.haiku.config}))
  that binds the default assistant and every Archon tier to the one model. Pi's
  extensions were off and Claude Code loaded no settings files.
- **Checked afterwards from each agent's own log.** Pi recorded ${qwen.modelCalls} calls, all to
  \`${Object.keys(qwen.modelsSeenInAgentLog).join(', ')}\`, and Strata's own request counter rose by ${metrics.strata.completedRequestsDelta}
  (${metrics.strata.completedRequestsBefore} to ${metrics.strata.completedRequestsAfter}) between the snapshots before and after the run. Claude Code recorded
  ${haiku.modelCalls} requests, all to \`${Object.keys(haiku.modelsSeenInAgentLog).join(', ')}\`, with no subagent turns.

## Caveats

- **One run each**, so there is little to say about run-to-run variation. The two
  ${haiku.label} runs give a hint: ${mmss(first.haiku.wallClockSeconds)} and ${mmss(haiku.wallClockSeconds)}, scoring ${first.haiku.acceptance.passed} and ${haiku.acceptance.passed} of ${haiku.acceptance.total}.
- **The harness differs as well as the model.** Pi and Claude Code send different system
  prompts and offer different tools.
- **The local speed is for this PC as it was set up, not the model's best.** Only ${n(Number(slots))} of ${n(Number(allSlots))}
  expert slots fitted on the GPU. Strata also warned that the drive reads its lookup
  table slowly (${n(Number(driveRate))} rows/s) with the current setting, and a second local model server was
  loaded on the same PC.
- **An advisor tool naming a larger model was offered to ${haiku.label} and never used**, as in
  the first comparison. All billed usage is ${haiku.label}.
- **A small personal \`AGENTS.md\`** (four lines about an unrelated skill) was again in
  ${qwen.label}'s system prompt and not in ${haiku.label}'s.
- **The runs overlapped in time** for about three minutes. One used the local GPU and the
  other the network.
- **Cost** is the figure Claude Code reported. The local run's electricity and hardware
  are not counted.

## Evidence

- [\`metrics.json\`](metrics.json): the figures in this comparison's tables.
- [\`logs/\`](../logs): each run's Archon transcript, run record, events, own report and a
  per-call summary of the agent's session log, plus Strata's counters and an engine-log
  excerpt. Home paths, the machine name and account names are replaced with placeholders.
- [\`acceptance/\`](acceptance) and [\`unit-tests/\`](unit-tests): grading output.
- [\`screenshots/full\`](screenshots/full): the original 2× captures.

Hardware for the local run: ${metrics.strata.gpu}, serving \`${metrics.strata.model}\` through Strata.
`;

await writeFile(path.join(here, 'report', 'REPORT.md'), md);
console.log(`wrote REPORT.md (${md.split('\n').length} lines)`);
