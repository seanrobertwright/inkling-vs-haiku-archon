// Number formats and tables shared by every comparison's report.
export const n = (value) => value.toLocaleString('en-US');
export const mmss = (seconds) => `${Math.floor(seconds / 60)}m ${String(Math.round(seconds % 60)).padStart(2, '0')}s`;
export const usd = (value) => (value === 0 ? '$0.00' : `$${value.toFixed(value < 1 ? 3 : 2)}`);
export const ratio = (a, b) => (a / b).toFixed(1);
export const pct = (part, whole) => `${Math.round((part / whole) * 100)}%`;
export const tools = (run) => Object.entries(run.toolCalls.byTool).sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name} ${count}`).join(', ');

/** The report's tables for one local run (left) and one cloud run (right). */
export function reportTables(local, cloud) {
  const areas = Object.keys(local.acceptance.byArea);
  const row = (label, a, b) => `| ${label} | ${a} | ${b} |`;
  const table = (rows) => [`| | ${local.label} | ${cloud.label} |`, '|---|---|---|', ...rows].join('\n');
  return {
    headline: table([
      row('Held-out acceptance checks passed', `**${local.acceptance.passed} / ${local.acceptance.total}**`, `**${cloud.acceptance.passed} / ${cloud.acceptance.total}**`),
      row('Wall-clock time for the run', `**${mmss(local.wallClockSeconds)}**`, `**${mmss(cloud.wallClockSeconds)}**`),
      ...(local.queuedSeconds ? [row('Wall clock without queueing (estimate)', `**${mmss(local.wallClockWithoutQueueSeconds)}**`, 'no queueing')] : []),
      row('API cost', `**${usd(local.costUsd)}** (local; electricity not measured)`, `**${usd(cloud.costUsd)}** (as reported by Claude Code)`),
      row('Output speed', `${local.outputTokensPerSecond} tokens/s`, `${cloud.outputTokensPerSecond} tokens/s`),
      row('Sessions used (of ' + local.loopIterationsAllowed + ' allowed)', local.loopIterationsUsed, cloud.loopIterationsUsed),
      row('Its own unit tests', `${local.unitTests.passed} / ${local.unitTests.tests} pass`, `${cloud.unitTests.passed} / ${cloud.unitTests.tests} pass`),
    ]),
    correctness: table([
      ...areas.map((area) => row(area, `${local.acceptance.byArea[area].passed} / ${local.acceptance.byArea[area].total}`, `${cloud.acceptance.byArea[area].passed} / ${cloud.acceptance.byArea[area].total}`)),
      row('**Total**', `**${local.acceptance.passed} / ${local.acceptance.total}**`, `**${cloud.acceptance.passed} / ${cloud.acceptance.total}**`),
      row('axe-core accessibility violations', local.acceptance.axeViolations.length, cloud.acceptance.axeViolations.length),
      row('Required `data-testid` hooks present', `${local.code.testIdsPresent} / ${local.code.testIdsRequired}`, `${cloud.code.testIdsPresent} / ${cloud.code.testIdsRequired}`),
      row('Run declared itself green', local.declaredGreen ? 'yes' : 'no', cloud.declaredGreen ? 'yes' : 'no'),
    ]),
    speed: table([
      row('Wall clock, launch to finish', mmss(local.wallClockSeconds), mmss(cloud.wallClockSeconds)),
      row('Time inside the workflow node', mmss(local.nodeSeconds), mmss(cloud.nodeSeconds)),
      row('Time waiting on the model', `${n(local.modelSeconds)} s (${pct(local.modelSeconds, local.nodeSeconds)} of the node)`, `${n(cloud.modelSeconds)} s (${pct(cloud.modelSeconds, cloud.nodeSeconds)} of the node)`),
      ...(local.queuedSeconds ? [row('Time queued behind other requests', `${n(local.queuedSeconds)} s (${pct(local.queuedSeconds, local.nodeSeconds)} of the node)`, 'none')] : []),
      row('Time running tools', `${n(local.toolSeconds)} s`, `${n(cloud.toolSeconds)} s`),
      row('Output speed (output tokens ÷ model time)', `${local.outputTokensPerSecond} tokens/s`, `${cloud.outputTokensPerSecond} tokens/s`),
    ]),
    tokens: table([
      row('Model calls', local.modelCalls, cloud.modelCalls),
      row('Tool calls', `${local.toolCalls.total} (${local.toolCalls.failed} failed)`, `${cloud.toolCalls.total} (${cloud.toolCalls.failed} failed)`),
      row('Tools used', tools(local), tools(cloud)),
      ...(local.toolsOffered ? [row('Tools the harness offered', local.toolsOffered.join(', '), 'Claude Code\'s built-in set')] : []),
      row('Prompt tokens, all calls', n(local.tokens.promptTotal), n(cloud.tokens.promptTotal)),
      row('of which read from cache', n(local.tokens.cacheRead), n(cloud.tokens.cacheRead)),
      row('of which written to cache', n(local.tokens.cacheWrite), n(cloud.tokens.cacheWrite)),
      row('of which uncached', n(local.tokens.promptFresh), n(cloud.tokens.promptFresh)),
      row('Size of the first prompt', n(local.tokens.firstPrompt), n(cloud.tokens.firstPrompt)),
      row('Largest prompt', n(local.tokens.largestPrompt), n(cloud.tokens.largestPrompt)),
      row('Output tokens', n(local.tokens.output), n(cloud.tokens.output)),
      row('of which reasoning', n(local.tokens.thinkingWithinOutput), n(cloud.tokens.thinkingWithinOutput)),
      row('API cost', usd(local.costUsd), usd(cloud.costUsd)),
    ]),
    code: table([
      row('Commits', local.code.commits.length, cloud.code.commits.length),
      row('Files', local.code.fileCount, cloud.code.fileCount),
      row('App code, non-blank lines (JS + CSS + HTML)', `${local.code.nonBlankLines.appTotal} (${local.code.nonBlankLines.js} + ${local.code.nonBlankLines.css} + ${local.code.nonBlankLines.html})`, `${cloud.code.nonBlankLines.appTotal} (${cloud.code.nonBlankLines.js} + ${cloud.code.nonBlankLines.css} + ${cloud.code.nonBlankLines.html})`),
      row('Test code, non-blank lines', local.code.nonBlankLines.tests, cloud.code.nonBlankLines.tests),
      row('README, non-blank lines', local.code.nonBlankLines.docs, cloud.code.nonBlankLines.docs),
      row('Bytes shipped to the browser', n(local.code.shippedBytes), n(cloud.code.shippedBytes)),
      row('Dependencies', local.code.dependencies, cloud.code.dependencies),
      row('URLs to other hosts in shipped code', local.code.externalUrlsInShippedCode.length, cloud.code.externalUrlsInShippedCode.length),
      row('Unit tests', `${local.unitTests.tests}, ${local.unitTests.failed === 0 ? 'all pass' : `${local.unitTests.failed} fail`}`, `${cloud.unitTests.tests}, ${cloud.unitTests.failed === 0 ? 'all pass' : `${cloud.unitTests.failed} fail`}`),
    ]),
  };
}
