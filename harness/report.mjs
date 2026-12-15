// Renders report/REPORT.md from report/metrics.json and runs.json, so every figure in
// the report is computed, not typed.
//
// Usage: node harness/report.mjs      (run from the repository root)
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const repoRoot = process.cwd();
const json = async (...parts) => JSON.parse(await readFile(path.join(repoRoot, ...parts), 'utf8'));
const metrics = await json('report', 'metrics.json');
const manifest = await json('runs.json');
const { inkling: ink, haiku: hai } = metrics.runs;

const n = (value) => value.toLocaleString('en-US');
const mmss = (seconds) => `${Math.floor(seconds / 60)}m ${String(Math.round(seconds % 60)).padStart(2, '0')}s`;
const usd = (value) => (value === 0 ? '$0.00' : `$${value.toFixed(value < 1 ? 3 : 2)}`);
const ratio = (a, b) => (a / b).toFixed(1);
const pct = (part, whole) => `${Math.round((part / whole) * 100)}%`;
const tools = (run) => Object.entries(run.toolCalls.byTool).sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name} ${count}`).join(', ');
const areas = Object.keys(ink.acceptance.byArea);
const row = (label, a, b) => `| ${label} | ${a} | ${b} |`;
const table = (rows) => [`| | ${ink.label} | ${hai.label} |`, '|---|---|---|', ...rows].join('\n');
const failure = ink.acceptance.failures[0];
const contrast = ink.acceptance.axeViolations?.[0];

const md = `# Inkling-2-mini vs Claude Haiku 5.5: one Archon workflow, one work order, two TODO apps

Both models built the same small TODO web app, unattended, through the same Archon
workflow (\`${metrics.workflow}\`) from the same written work order
([\`${metrics.workOrder}\`](../${metrics.workOrder})). ${ink.label} ran on a local GPU
(${ink.route}). ${hai.label} ran in the cloud
(${hai.route}).

**Both finished in one session and both apps work.** ${hai.label} passed
${hai.acceptance.passed} of ${hai.acceptance.total} held-out browser checks in
${mmss(hai.wallClockSeconds)}. ${ink.label} passed ${ink.acceptance.passed} of
${ink.acceptance.total} in ${mmss(ink.wallClockSeconds)}, missing one accessibility
check, at no API cost.

![Both home screens side by side](screenshots/side-by-side.png)

## Headline numbers

${table([
  row('Held-out acceptance checks passed', `**${ink.acceptance.passed} / ${ink.acceptance.total}**`, `**${hai.acceptance.passed} / ${hai.acceptance.total}**`),
  row('Wall-clock time for the run', `**${mmss(ink.wallClockSeconds)}**`, `**${mmss(hai.wallClockSeconds)}**`),
  row('API cost', `**${usd(ink.costUsd)}** (local; electricity not measured)`, `**${usd(hai.costUsd)}** (as reported by Claude Code)`),
  row('Output speed', `${ink.outputTokensPerSecond} tokens/s`, `${hai.outputTokensPerSecond} tokens/s`),
  row('Sessions used (of ' + ink.loopIterationsAllowed + ' allowed)', ink.loopIterationsUsed, hai.loopIterationsUsed),
  row('Its own unit tests', `${ink.unitTests.passed} / ${ink.unitTests.tests} pass`, `${hai.unitTests.passed} / ${hai.unitTests.tests} pass`),
])}

## Home screens

Each app was loaded in headless Chromium at 1280×800 and seeded with the same five
todos, two of them completed.

| ${ink.label} | ${hai.label} |
|---|---|
| ![${ink.label} home screen](screenshots/inkling-home.png) | ![${hai.label} home screen](screenshots/haiku-home.png) |
| ![${ink.label} empty state](screenshots/inkling-empty.png) | ![${hai.label} empty state](screenshots/haiku-empty.png) |

At phone width (390px):

| ${ink.label} | ${hai.label} |
|---|---|
| <img src="screenshots/inkling-mobile.png" alt="${ink.label} at phone width" width="300"> | <img src="screenshots/haiku-mobile.png" alt="${hai.label} at phone width" width="300"> |

## Correctness

The acceptance suite ([\`harness/acceptance.mjs\`](../harness/acceptance.mjs)) was held
out: neither model saw it. It drives each app in a real browser through the
\`data-testid\` hooks the work order specifies.

${table([
  ...areas.map((area) => row(area, `${ink.acceptance.byArea[area].passed} / ${ink.acceptance.byArea[area].total}`, `${hai.acceptance.byArea[area].passed} / ${hai.acceptance.byArea[area].total}`)),
  row('**Total**', `**${ink.acceptance.passed} / ${ink.acceptance.total}**`, `**${hai.acceptance.passed} / ${hai.acceptance.total}**`),
  row('axe-core accessibility violations', ink.acceptance.axeViolations.length, hai.acceptance.axeViolations.length),
  row('Required `data-testid` hooks present', `${ink.code.testIdsPresent} / ${ink.code.testIdsRequired}`, `${hai.code.testIdsPresent} / ${hai.code.testIdsRequired}`),
  row('Run declared itself green', ink.declaredGreen ? 'yes' : 'no', hai.declaredGreen ? 'yes' : 'no'),
])}

${ink.label}'s one miss: \`${failure.check}\`. ${contrast ? `axe-core reports a \`${contrast.id}\` violation (${contrast.impact}) on ${contrast.nodes} element: the dimmed text of a completed todo is too faint against its background.` : ''}
Every functional behaviour in the work order (add, toggle, edit, delete, filter,
counter, clear completed, persistence, corrupt-data recovery, keyboard use and the
360px layout) passed for both apps.

## Speed

${table([
  row('Wall clock, launch to finish', mmss(ink.wallClockSeconds), mmss(hai.wallClockSeconds)),
  row('Time inside the workflow node', mmss(ink.nodeSeconds), mmss(hai.nodeSeconds)),
  row('Time waiting on the model', `${n(ink.modelSeconds)} s (${pct(ink.modelSeconds, ink.nodeSeconds)} of the node)`, `${n(hai.modelSeconds)} s (${pct(hai.modelSeconds, hai.nodeSeconds)} of the node)`),
  row('Time running tools', `${n(ink.toolSeconds)} s`, `${n(hai.toolSeconds)} s`),
  row('Output speed (output tokens ÷ model time)', `${ink.outputTokensPerSecond} tokens/s`, `${hai.outputTokensPerSecond} tokens/s`),
])}

${hai.label} generated text about ${ratio(hai.outputTokensPerSecond, ink.outputTokensPerSecond)}× faster, but
its run was only ${ratio(ink.wallClockSeconds, hai.wallClockSeconds)}× quicker overall, because it also wrote
${ratio(hai.tokens.output, ink.tokens.output)}× as many tokens and spent ${n(hai.toolSeconds)} s running tools.

## Effort and tokens

${table([
  row('Model calls', ink.modelCalls, hai.modelCalls),
  row('Tool calls', `${ink.toolCalls.total} (${ink.toolCalls.failed} failed)`, `${hai.toolCalls.total} (${hai.toolCalls.failed} failed)`),
  row('Tools used', tools(ink), tools(hai)),
  ...(ink.toolsOffered ? [row('Tools the harness offered', ink.toolsOffered.join(', '), 'Claude Code\'s built-in set')] : []),
  row('Prompt tokens, all calls', n(ink.tokens.promptTotal), n(hai.tokens.promptTotal)),
  row('of which read from cache', n(ink.tokens.cacheRead), n(hai.tokens.cacheRead)),
  row('of which written to cache', n(ink.tokens.cacheWrite), n(hai.tokens.cacheWrite)),
  row('of which uncached', n(ink.tokens.promptFresh), n(hai.tokens.promptFresh)),
  row('Size of the first prompt', n(ink.tokens.firstPrompt), n(hai.tokens.firstPrompt)),
  row('Largest prompt', n(ink.tokens.largestPrompt), n(hai.tokens.largestPrompt)),
  row('Output tokens', n(ink.tokens.output), n(hai.tokens.output)),
  row('of which reasoning', n(ink.tokens.thinkingWithinOutput), n(hai.tokens.thinkingWithinOutput)),
  row('API cost', usd(ink.costUsd), usd(hai.costUsd)),
])}

The first prompt is the fixed overhead each harness sends before any work: its system
prompt, its tool definitions and the work order. Claude Code's is about
${ratio(hai.tokens.firstPrompt, ink.tokens.firstPrompt)}× the size of Pi's, and ${hai.label} made ${ratio(hai.modelCalls, ink.modelCalls)}× as many calls. Together
those explain most of its ${ratio(hai.tokens.promptTotal, ink.tokens.promptTotal)}× larger prompt total, ${pct(hai.tokens.cacheRead, hai.tokens.promptTotal)} of which was read from cache.

## What each model wrote

${table([
  row('Commits', ink.code.commits.length, hai.code.commits.length),
  row('Files', ink.code.fileCount, hai.code.fileCount),
  row('App code, non-blank lines (JS + CSS + HTML)', `${ink.code.nonBlankLines.appTotal} (${ink.code.nonBlankLines.js} + ${ink.code.nonBlankLines.css} + ${ink.code.nonBlankLines.html})`, `${hai.code.nonBlankLines.appTotal} (${hai.code.nonBlankLines.js} + ${hai.code.nonBlankLines.css} + ${hai.code.nonBlankLines.html})`),
  row('Test code, non-blank lines', ink.code.nonBlankLines.tests, hai.code.nonBlankLines.tests),
  row('README, non-blank lines', ink.code.nonBlankLines.docs, hai.code.nonBlankLines.docs),
  row('Bytes shipped to the browser', n(ink.code.shippedBytes), n(hai.code.shippedBytes)),
  row('Dependencies', ink.code.dependencies, hai.code.dependencies),
  row('URLs to other hosts in shipped code', ink.code.externalUrlsInShippedCode.length, hai.code.externalUrlsInShippedCode.length),
  row('Unit tests', `${ink.unitTests.tests}, all pass`, `${hai.unitTests.tests}, all pass`),
])}

How each one checked its own work before declaring it done, from its own report
([Inkling](../logs/inkling/implementation.md), [Haiku](../logs/haiku/implementation.md)):

- **${ink.label}** ran its unit tests, syntax-checked both modules and confirmed the
  server returned the page. It did not open the app in a browser. One tool call failed
  (a test command that pointed at a folder) and it corrected the command on the next call.
- **${hai.label}** did the same and also drove the page in headless Chrome over the
  DevTools protocol with a scenario script of its own, then fixed what that turned up
  (a missing favicon that logged a console error).

The apps are on their own branches:
${Object.values(manifest.runs).map((run) => `\`${run.branch}\``).join(' and ')}.

## How the comparison was run

- **Same workflow.** The bundled \`${metrics.workflow}\`: one loop node that gets up to
  ${ink.loopIterationsAllowed} fresh sessions to build the work, commit it and declare a structured verdict.
- **Same input.** [\`${metrics.workOrder}\`](../${metrics.workOrder}), passed as the workflow's \`work\` input.
  Both runs started from the same empty commit (\`${manifest.baselineBranch}\`), each in its own git worktree.
- **One model per run.** Each run loaded a config layer
  ([\`${manifest.runs.inkling.config}\`](../${manifest.runs.inkling.config}), [\`${manifest.runs.haiku.config}\`](../${manifest.runs.haiku.config}))
  that binds the default assistant and every Archon tier to the one model. Pi's
  extensions were switched off and Claude Code loaded no settings files, so no
  plugins, skills or custom agents reached either model. Claude Code loaded
  ${hai.contextFilesLoaded.length} instruction files and Pi loaded ${ink.contextFilesLoaded.length} (see Caveats).
- **Checked afterwards from each agent's own log.** Pi recorded ${ink.modelCalls} calls,
  all to \`${Object.keys(ink.modelsSeenInAgentLog).join(', ')}\`, and Strata's own request counter rose
  by ${metrics.strata.completedRequestsDelta} (${metrics.strata.completedRequestsBefore} to ${metrics.strata.completedRequestsAfter}) between the snapshots taken just before the launch and after the run. Claude Code recorded ${hai.modelCalls} requests, all to
  \`${Object.keys(hai.modelsSeenInAgentLog).join(', ')}\`, with no subagent turns.
- **Same grading.** [\`harness/grade.mjs\`](../harness/grade.mjs) exports each branch and
  runs the app's own tests, the acceptance suite and the screenshot capture.

## Caveats

- **One run each.** There is no repeat, so no measure of run-to-run variation.
- **The harness differs as well as the model.** Pi and Claude Code send different
  system prompts and offer different tools, so this compares two model-plus-harness
  stacks. That is the intended comparison, but the gap is not down to the models alone.
- **Reasoning.** ${hai.label} ran with Claude Code's default thinking and spent
  ${pct(hai.tokens.thinkingWithinOutput, hai.tokens.output)} of its output tokens on it. Pi's thinking level for ${ink.label} was off, which
  is how the model is registered, and Pi counted ${n(ink.tokens.thinkingWithinOutput)} reasoning tokens.
- **An advisor tool was offered to ${hai.label} and never used.** Claude Code attaches a
  deferred advisor tool that names a larger model to its requests. It was called
  0 times: all ${hai.modelCalls} requests and all billed usage are ${hai.label}.
- **A small personal \`AGENTS.md\`** (four lines about an unrelated skill) sits in a parent
  folder of the worktrees, and Pi put it in ${ink.label}'s system prompt. Claude Code
  loaded no instruction files for ${hai.label}.
- **The runs overlapped in time** on one machine. One used the local GPU and the other
  the network, so they competed for little, but not for nothing.
- **Cost** is the figure Claude Code reported for the session. The local run's
  electricity and hardware are not counted.
- **Earlier attempts.** ${manifest.earlierAttempts.filter((a) => a.status === 'failed').length} launches failed before any model call (a missing branch in Archon's managed
  clone), and ${manifest.earlierAttempts.filter((a) => a.status === 'cancelled').length} ${hai.label} run was cancelled about a minute in and discarded, because Claude Code
  had picked up a personal \`CLAUDE.md\` that the other run did not get. Their records are in
  [\`logs/earlier-attempts\`](../logs/earlier-attempts).
- **Commit ids.** The ${hai.label} branch was re-committed with a no-reply author email
  before publishing, so its commit ids differ from the ones in its own report. The file
  contents are identical.

## Evidence

- [\`metrics.json\`](metrics.json): every figure above.
- [\`logs/\`](../logs): each run's Archon transcript, run record, events, its own
  implementation report and a per-call summary of the agent's session log. Home paths,
  the machine name and account names are replaced with placeholders.
- [\`acceptance/\`](acceptance) and [\`unit-tests/\`](unit-tests): grading output.
- [\`screenshots/full\`](screenshots/full): the original 2× captures.

Hardware for the local run: ${metrics.strata.gpu}, serving \`${metrics.strata.model}\` through Strata.
`;

await writeFile(path.join(repoRoot, 'report', 'REPORT.md'), md);
console.log(`wrote report/REPORT.md (${md.split('\n').length} lines)`);
