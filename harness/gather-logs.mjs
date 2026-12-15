// Copies each run's logs out of Archon's home and the agents' own session folders into
// logs/<name>/, with machine-specific and personal strings replaced.
//
// This is the only script that reads outside the repository. It needs the machine the
// runs happened on. Everything in metrics.mjs works from what this writes.
//
// Usage: node harness/gather-logs.mjs [comparison-folder]      (run from the repository root)
import { execFileSync } from 'node:child_process';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

const repoRoot = process.cwd();
// The comparison's own folder: runs.json, logs/ and report/ live there. Default: the root.
const base = path.resolve(repoRoot, process.argv[2] ?? '.');
const manifest = JSON.parse(await readFile(path.join(base, 'runs.json'), 'utf8'));

const git = (...args) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim();
const remote = git('remote', 'get-url', 'origin').replace(/\.git$/, '');
const [owner, repo] = new URL(remote).pathname.split('/').filter(Boolean);
const archonHome = path.join(os.homedir(), '.archon');
const workspace = path.join(archonHome, 'workspaces', owner, repo);

// ---- Sanitising ---------------------------------------------------------------------
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const user = os.userInfo().username;
const sep = String.raw`(?:\\+|/)`;
const globalGitEmail = (() => {
  try {
    return execFileSync('git', ['config', '--global', 'user.email'], { encoding: 'utf8' }).trim();
  } catch {
    return '';
  }
})();
const replacements = [
  // Home directory in Windows, JSON-escaped (to any depth), forward-slash and Git Bash forms.
  [new RegExp(`[A-Za-z]:${sep}Users${sep}${escapeRegExp(user)}`, 'g'), '~'],
  [new RegExp(`/[a-z]/Users/${escapeRegExp(user)}`, 'g'), '~'],
  ...(globalGitEmail ? [[new RegExp(escapeRegExp(globalGitEmail), 'gi'), '<email>']] : []),
  [new RegExp(escapeRegExp(owner), 'g'), '<owner>'],
  [new RegExp(escapeRegExp(os.hostname()), 'gi'), '<host>'],
  [new RegExp(escapeRegExp(user), 'g'), '<user>'],
];
const sanitize = (text) => replacements.reduce((t, [pattern, to]) => t.replace(pattern, to), text);

/** Drops fields that are internal identifiers or encrypted blobs, not evidence. */
function prune(value) {
  if (Array.isArray(value)) return value.map(prune);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (['ciphertext', 'cli_detached_launch_token', 'userId', 'user_id'].includes(k)) continue;
      out[k] = prune(v);
    }
    return out;
  }
  return value;
}

async function put(dir, file, text) {
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, file), sanitize(text));
}
const archonJson = (...args) =>
  JSON.parse(execFileSync('archon', [...args, '--json'], { cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 }));

async function findFile(root, predicate) {
  const entries = await readdir(root, { withFileTypes: true, recursive: true }).catch(() => []);
  const hit = entries.find((e) => e.isFile() && predicate(e.name));
  return hit ? path.join(hit.parentPath, hit.name) : null;
}
const jsonl = (text) => text.split('\n').filter(Boolean).flatMap((line) => {
  try {
    return [JSON.parse(line)];
  } catch {
    return [];
  }
});

// ---- Per-run evidence ---------------------------------------------------------------
async function gatherRun(name, run) {
  const dir = path.join(base, 'logs', name);
  const transcriptText = await readFile(path.join(workspace, 'logs', `${run.runId}.jsonl`), 'utf8');
  await put(dir, 'transcript.jsonl', transcriptText);
  await put(dir, 'run.json', JSON.stringify(prune(archonJson('workflow', 'get', run.runId, '--verbose')), null, 2) + '\n');
  await put(dir, 'events.json', JSON.stringify(prune(archonJson('workflow', 'get', run.runId, '--verbose', '--events')), null, 2) + '\n');

  const artifacts = path.join(workspace, 'artifacts', 'runs', run.runId);
  for (const [from, to] of [['implementation.md', 'implementation.md'], [path.join('nodes', 'implement.md'), 'declared-result.md']]) {
    const text = await readFile(path.join(artifacts, from), 'utf8').catch(() => null);
    if (text !== null) await put(dir, to, text);
  }

  // The agent's own session log is the independent record of which model answered each
  // call. Only a per-call summary is kept: the raw files hold account details.
  const preview = jsonl(transcriptText).find((r) => r.execution?.binding?.sessionPreview)?.execution.binding.sessionPreview;
  const summary = run.provider === 'claude' ? await claudeSummary(preview) : await piSummary(preview);
  await put(dir, 'agent-session-summary.json', JSON.stringify(summary, null, 2) + '\n');
  console.log(`${name}: ${summary.calls.length} model calls, models seen: ${Object.keys(summary.modelsSeen).join(', ')}`);
}

async function claudeSummary(preview) {
  const file = await findFile(path.join(os.homedir(), '.claude', 'projects'), (n) => n.startsWith(preview) && n.endsWith('.jsonl'));
  const rows = jsonl(await readFile(file, 'utf8'));
  const byMessage = new Map();
  for (const r of rows.filter((x) => x.type === 'assistant')) {
    const m = r.message;
    const call = byMessage.get(m.id) ?? { at: r.timestamp, model: m.model, tools: [], blocks: {} };
    for (const block of m.content ?? []) {
      call.blocks[block.type] = (call.blocks[block.type] ?? 0) + 1;
      if (block.type === 'tool_use') call.tools.push(block.name);
    }
    // Every content block of one response repeats the response's usage: keep the last.
    call.usage = {
      input: m.usage.input_tokens,
      output: m.usage.output_tokens,
      thinking: m.usage.output_tokens_details?.thinking_tokens ?? 0,
      cacheRead: m.usage.cache_read_input_tokens,
      cacheWrite: m.usage.cache_creation_input_tokens,
      iterationTypes: (m.usage.iterations ?? []).map((i) => i.type),
    };
    byMessage.set(m.id, call);
  }
  const calls = [...byMessage.values()];
  const requests = rows.filter((x) => x.type === 'api-request');
  const shape = rows.find((x) => x.type === 'api-request-shape');
  const offeredTools = JSON.stringify(shape ?? '').match(/"type":"advisor_[0-9]+","name":"advisor","model":"([^"]+)"/);
  const cost = rows.findLast((x) => x.type === 'cost-state');
  return {
    source: 'Claude Code session log (summary only)',
    sessionId: preview,
    claudeCodeVersion: requests[0]?.version ?? null,
    modelsSeen: count(calls.map((c) => c.model)),
    apiRequestModels: count(requests.map((r) => r.params?.model)),
    sidechainRows: rows.filter((r) => r.isSidechain).length,
    instructionFilesLoaded: rows.filter((r) => r.attachment?.type === 'instructions').flatMap((r) => r.attachment.files.map((f) => f.path)),
    agentTypesListed: rows.find((r) => r.attachment?.type === 'agent_listing_delta')?.attachment.addedTypes ?? [],
    advisorTool: {
      offeredWithModel: offeredTools?.[1] ?? null,
      timesCalled: calls.filter((c) => c.tools.includes('advisor') || c.usage.iterationTypes.some((t) => t !== 'message')).length,
    },
    totals: cost && {
      costUsd: cost.totalCostUSD,
      apiDurationMs: cost.totalAPIDuration,
      toolDurationMs: cost.totalToolDuration,
      sessionDurationMs: cost.totalDuration,
      linesAdded: cost.totalLinesAdded,
      linesRemoved: cost.totalLinesRemoved,
      modelUsage: cost.modelUsage,
    },
    calls,
  };
}

async function piSummary(preview) {
  const file = await findFile(path.join(os.homedir(), '.pi', 'agent', 'sessions'), (n) => n.includes(`_${preview}`) && n.endsWith('.jsonl'));
  const rows = jsonl(await readFile(file, 'utf8'));
  const system = rows.find((r) => r.message?.role === 'system')?.message;
  const calls = rows
    .filter((r) => r.message?.role === 'assistant')
    .map((r) => ({
      at: r.timestamp,
      provider: r.message.provider,
      model: r.message.model,
      responseId: r.message.responseId,
      durationMs: r.message.durationMs,
      stopReason: r.message.stopReason,
      tools: (r.message.content ?? []).filter((b) => b.type === 'toolCall').map((b) => b.name),
      usage: {
        input: r.message.usage.input,
        output: r.message.usage.output,
        thinking: r.message.usage.reasoning ?? 0,
        cacheRead: r.message.usage.cacheRead,
        cacheWrite: r.message.usage.cacheWrite,
      },
    }));
  return {
    source: 'Pi session log (summary only)',
    sessionId: preview,
    modelsSeen: count(calls.map((c) => `${c.provider}/${c.model}`)),
    modelChanges: rows.filter((r) => r.type === 'model_change').map((r) => `${r.provider}/${r.modelId}`),
    thinkingLevel: rows.find((r) => r.type === 'thinking_level_change')?.thinkingLevel ?? null,
    contextFilesInSystemPrompt: [...(system?.sections?.project_context ?? '').matchAll(/<project_instructions path="([^"]+)">/g)].map((m) => m[1]),
    toolsOffered: (system?.toolsAdded ?? []).map((t) => t.name),
    calls,
  };
}

function count(values) {
  const out = {};
  for (const v of values) out[v ?? 'unknown'] = (out[v ?? 'unknown'] ?? 0) + 1;
  return out;
}

// ---- Go -------------------------------------------------------------------------------
for (const [name, run] of Object.entries(manifest.runs)) await gatherRun(name, run);

for (const attempt of manifest.earlierAttempts) {
  const dir = path.join(base, 'logs', 'earlier-attempts');
  await put(dir, `${attempt.runId}.run.json`, JSON.stringify(prune(archonJson('workflow', 'get', attempt.runId, '--verbose')), null, 2) + '\n');
  const transcript = await readFile(path.join(workspace, 'logs', `${attempt.runId}.jsonl`), 'utf8').catch(() => null);
  if (transcript) await put(dir, `${attempt.runId}.transcript.jsonl`, transcript);
}

// Strata's own counters, captured before the first launch and after the Inkling run.
for (const when of ['before', 'after']) {
  const text = await readFile(path.join(base, 'logs', 'raw', `strata-status-${when}.txt`), 'utf8').catch(() => null);
  if (text !== null) await put(path.join(base, 'logs', 'strata'), `status-${when}.txt`, text.replace(/^﻿/, ''));
}
console.log('logs written to logs/');
