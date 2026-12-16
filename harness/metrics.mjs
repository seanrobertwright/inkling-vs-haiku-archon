// Builds report/metrics.json from what is in the repository: the gathered logs
// (logs/), the grading output (report/) and the two build branches.
//
// Usage: node harness/metrics.mjs [comparison-folder]      (run from the repository root)
import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const repoRoot = process.cwd();
// The comparison's own folder: runs.json, logs/ and report/ live there. Default: the root.
const base = path.resolve(repoRoot, process.argv[2] ?? '.');
const read = (...parts) => readFile(path.join(base, ...parts), 'utf8');
const json = async (...parts) => JSON.parse(await read(...parts));
const git = (...args) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const sum = (values) => values.reduce((a, b) => a + b, 0);
const round = (n, places = 1) => Number(n.toFixed(places));
const manifest = await json('runs.json');

const accounting = await json('logs', 'strata', 'accounting.json').catch(() => null);

const TEST_IDS = [
  'new-todo', 'todo-list', 'todo-item', 'todo-toggle', 'todo-label', 'todo-edit', 'todo-delete',
  'filter-all', 'filter-active', 'filter-completed', 'items-left', 'clear-completed', 'empty-state',
];

async function runMetrics(name, run) {
  const rows = (await read('logs', name, 'transcript.jsonl')).split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const record = await json('logs', name, 'run.json');
  const session = await json('logs', name, 'agent-session-summary.json');
  const node = rows.find((r) => r.type === 'node_complete' && r.execution);
  const iterations = rows.filter((r) => r.type === 'node_complete' && /-iteration-\d+$/.test(r.step ?? '')).length;
  const exec = node.execution;
  const tokens = exec.spend.tokens.value;
  const declared = record.terminal_record.returns.value;

  // Tool calls, with how long each took (call row to its terminal update row).
  const events = rows.filter((r) => r.type === 'provider_event').map((r) => ({ ...r.event, at: Date.parse(r.observedAt ?? r.ts) }));
  const calls = events.filter((e) => e.type === 'tool_call');
  const updates = events.filter((e) => e.type === 'tool_call_update' && ['completed', 'failed'].includes(e.status));
  const byTool = {};
  let toolMs = 0;
  let failed = 0;
  for (const call of calls) {
    byTool[call.name] = (byTool[call.name] ?? 0) + 1;
    const end = updates.find((u) => u.toolCallId === call.toolCallId);
    if (end) toolMs += Math.max(0, end.at - call.at);
    if (end?.status === 'failed') failed += 1;
  }

  // Model time and tokens per call come from the agent's own session log.
  const modelCalls = session.calls.length;
  const thinking = session.totals?.modelUsage ? sum(Object.values(session.totals.modelUsage).map((m) => m.thinkingTokens)) : sum(session.calls.map((c) => c.usage.thinking));
  // When other programs used the model server too (strata-accounting.mjs), the engine's own
  // time on this run is the model time and the rest of each call was spent queueing.
  const shared = accounting?.run === name ? accounting : null;
  const modelMs = shared?.runEngineMs ?? session.totals?.apiDurationMs ?? sum(session.calls.map((c) => c.durationMs));
  const freshInput = tokens.input - tokens.cacheRead - tokens.cacheWrite;

  const wallMs = Date.parse(record.completed_at) - Date.parse(record.started_at);
  return {
    label: run.label,
    route: run.route,
    provider: exec.binding.provider,
    modelRequested: exec.binding.model.requested,
    tier: exec.binding.tier,
    runId: run.runId,
    status: record.status,
    outcome: record.outcome,
    declaredGreen: declared.green,
    declaredSummary: declared.summary,
    loopIterationsUsed: iterations,
    loopIterationsAllowed: 5,
    startedAt: record.started_at,
    completedAt: record.completed_at,
    wallClockSeconds: round(wallMs / 1000),
    nodeSeconds: round(exec.timing.durationMs / 1000),
    modelSeconds: round(modelMs / 1000),
    toolSeconds: round(toolMs / 1000),
    ...(shared && { queuedSeconds: round(shared.queuedMs / 1000), wallClockWithoutQueueSeconds: round((wallMs - shared.queuedMs) / 1000) }),
    modelCalls,
    modelsSeenInAgentLog: session.modelsSeen,
    contextFilesLoaded: session.contextFilesInSystemPrompt ?? session.instructionFilesLoaded ?? [],
    toolsOffered: session.toolsOffered ?? null,
    tokens: {
      promptTotal: tokens.input,
      promptFresh: freshInput,
      cacheRead: tokens.cacheRead,
      cacheWrite: tokens.cacheWrite,
      output: tokens.output,
      thinkingWithinOutput: thinking,
      averagePromptPerCall: Math.round(tokens.input / modelCalls),
      firstPrompt: session.calls[0].usage.input + session.calls[0].usage.cacheRead + session.calls[0].usage.cacheWrite,
      largestPrompt: Math.max(...session.calls.map((c) => c.usage.input + c.usage.cacheRead + c.usage.cacheWrite)),
    },
    outputTokensPerSecond: round(tokens.output / (modelMs / 1000)),
    costUsd: exec.spend.costUsd.value,
    costSource: exec.spend.costUsd.source,
    toolCalls: { total: calls.length, failed, byTool },
  };
}

function codeMetrics(run) {
  const branch = run.branch;
  const files = git('ls-tree', '-r', '--long', branch).trim().split('\n').map((line) => {
    const [meta, file] = line.split('\t');
    return { file, bytes: Number(meta.trim().split(/\s+/)[3]) };
  });
  const content = (file) => git('show', `${branch}:${file}`);
  const lines = (file) => content(file).split('\n').filter((l) => l.trim() !== '').length;
  const isTest = (f) => /(^|\/)tests?\//.test(f) || /\.test\.[cm]?js$/.test(f);
  const kind = (f) => (isTest(f) ? 'tests' : f.endsWith('.js') || f.endsWith('.mjs') ? 'js' : f.endsWith('.css') ? 'css' : f.endsWith('.html') ? 'html' : f.endsWith('.md') ? 'docs' : 'other');
  const loc = { js: 0, css: 0, html: 0, tests: 0, docs: 0, other: 0 };
  for (const f of files) loc[kind(f.file)] += lines(f.file);

  const shipped = files.filter((f) => ['js', 'css', 'html'].includes(kind(f.file)));
  const source = shipped.map((f) => content(f.file)).join('\n');
  const pkg = JSON.parse(content('package.json'));
  const commits = git('log', '--reverse', '--format=%h\t%s', `${manifest.baselineBranch}..${branch}`).trim().split('\n').map((l) => {
    const [sha, subject] = l.split('\t');
    return { sha, subject };
  });
  return {
    branch,
    commits,
    files: files.map((f) => f.file),
    fileCount: files.length,
    nonBlankLines: { ...loc, appTotal: loc.js + loc.css + loc.html },
    shippedBytes: sum(shipped.map((f) => f.bytes)),
    dependencies: Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).length,
    testScript: pkg.scripts?.test ?? null,
    externalUrlsInShippedCode: [...new Set(source.match(/https?:\/\/[^\s"'<>)]+/g) ?? [])].filter((u) => !u.startsWith('http://www.w3.org/')),
    testIdsPresent: TEST_IDS.filter((id) => source.includes(id)).length,
    testIdsRequired: TEST_IDS.length,
    // Clearing a container with innerHTML = '' is not markup injection, so it is not counted.
    buildsMarkupFromStrings: /\.innerHTML\s*\+?=(?!\s*(?:''|""|``))|insertAdjacentHTML/.test(source),
  };
}

async function gradeMetrics(name) {
  const acceptance = await json('report', 'acceptance', `${name}.json`);
  const unitLog = await read('report', 'unit-tests', `${name}.txt`);
  const figure = (label) => Number(unitLog.match(new RegExp(`ℹ ${label} (\\d+)`))?.[1] ?? NaN);
  return {
    unitTests: { exitCode: Number(unitLog.match(/exit (-?\d+)/)[1]), tests: figure('tests'), passed: figure('pass'), failed: figure('fail') },
    acceptance: {
      passed: acceptance.passed,
      total: acceptance.total,
      byArea: acceptance.byArea,
      failures: acceptance.results.filter((r) => !r.passed).map((r) => ({ check: `${r.area}: ${r.name}`, error: r.error })),
      axeViolations: acceptance.axe?.violations ?? null,
    },
  };
}

// Strata's own request counter and GPU line, from the snapshots either side of the runs.
const strata = {};
for (const when of ['before', 'after']) {
  const text = await read('logs', 'strata', `status-${when}.txt`);
  strata[`completedRequests${when === 'before' ? 'Before' : 'After'}`] = Number(text.match(/Completed\s+(\d+)/)[1]);
  strata.model = text.match(/^Model\s+(\S+)/m)[1];
  const gpu = text.match(/^GPU 0\s+(.+?)\s+[\d.]+\/([\d.]+) GiB/m);
  strata.gpu = `${gpu[1].trim()} (${gpu[2]} GiB)`;
}
strata.completedRequestsDelta = strata.completedRequestsAfter - strata.completedRequestsBefore;

const metrics = { generatedFrom: 'logs/, report/ and the build branches', workflow: manifest.workflow, workOrder: manifest.workOrder, strata, runs: {} };
for (const [name, run] of Object.entries(manifest.runs)) {
  metrics.runs[name] = { ...(await runMetrics(name, run)), code: codeMetrics(run), ...(await gradeMetrics(name)) };
}
await writeFile(path.join(base, 'report', 'metrics.json'), JSON.stringify(metrics, null, 2) + '\n');
console.log(JSON.stringify(metrics, (k, v) => (k === 'declaredSummary' || k === 'files' ? undefined : v), 1));
