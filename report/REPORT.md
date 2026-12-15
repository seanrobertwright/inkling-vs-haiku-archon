# Inkling-2-mini vs Claude Haiku 5.5: one Archon workflow, one work order, two TODO apps

Both models built the same small TODO web app, unattended, through the same Archon
workflow (`archon-implement`) from the same written work order
([`BRIEF.md`](../BRIEF.md)). Inkling-2-mini ran on a local GPU
(Strata → Pi → Archon). Claude Haiku 5.5 ran in the cloud
(Anthropic API → Claude Code CLI → Archon).

**Both finished in one session and both apps work.** Claude Haiku 5.5 passed
49 of 49 held-out browser checks in
3m 53s. Inkling-2-mini passed 48 of
49 in 7m 01s, missing one accessibility
check, at no API cost.

![Both home screens side by side](screenshots/side-by-side.png)

## Headline numbers

| | Inkling-2-mini | Claude Haiku 5.5 |
|---|---|---|
| Held-out acceptance checks passed | **48 / 49** | **49 / 49** |
| Wall-clock time for the run | **7m 01s** | **3m 53s** |
| API cost | **$0.00** (local; electricity not measured) | **$0.045** (as reported by Claude Code) |
| Output speed | 21.5 tokens/s | 225.4 tokens/s |
| Sessions used (of 5 allowed) | 1 | 1 |
| Its own unit tests | 9 / 9 pass | 18 / 18 pass |

## Home screens

Each app was loaded in headless Chromium at 1280×800 and seeded with the same five
todos, two of them completed.

| Inkling-2-mini | Claude Haiku 5.5 |
|---|---|
| ![Inkling-2-mini home screen](screenshots/inkling-home.png) | ![Claude Haiku 5.5 home screen](screenshots/haiku-home.png) |
| ![Inkling-2-mini empty state](screenshots/inkling-empty.png) | ![Claude Haiku 5.5 empty state](screenshots/haiku-empty.png) |

At phone width (390px):

| Inkling-2-mini | Claude Haiku 5.5 |
|---|---|
| <img src="screenshots/inkling-mobile.png" alt="Inkling-2-mini at phone width" width="300"> | <img src="screenshots/haiku-mobile.png" alt="Claude Haiku 5.5 at phone width" width="300"> |

## Correctness

The acceptance suite ([`harness/acceptance.mjs`](../harness/acceptance.mjs)) was held
out: neither model saw it. It drives each app in a real browser through the
`data-testid` hooks the work order specifies.

| | Inkling-2-mini | Claude Haiku 5.5 |
|---|---|---|
| Load | 4 / 4 | 4 / 4 |
| Empty state | 3 / 3 | 3 / 3 |
| Add | 7 / 7 | 7 / 7 |
| Toggle | 4 / 4 | 4 / 4 |
| Edit | 6 / 6 | 6 / 6 |
| Delete | 1 / 1 | 1 / 1 |
| Filter | 6 / 6 | 6 / 6 |
| Counter | 4 / 4 | 4 / 4 |
| Clear completed | 3 / 3 | 3 / 3 |
| Persistence | 3 / 3 | 3 / 3 |
| Keyboard | 4 / 4 | 4 / 4 |
| Layout | 2 / 2 | 2 / 2 |
| Accessibility | 1 / 2 | 2 / 2 |
| **Total** | **48 / 49** | **49 / 49** |
| axe-core accessibility violations | 1 | 0 |
| Required `data-testid` hooks present | 13 / 13 | 13 / 13 |
| Run declared itself green | yes | yes |

Inkling-2-mini's one miss: `Accessibility: axe-core finds no violations (empty and populated)`. axe-core reports a `color-contrast` violation (serious) on 1 element: the dimmed text of a completed todo is too faint against its background.
Every functional behaviour in the work order (add, toggle, edit, delete, filter,
counter, clear completed, persistence, corrupt-data recovery, keyboard use and the
360px layout) passed for both apps.

## Speed

| | Inkling-2-mini | Claude Haiku 5.5 |
|---|---|---|
| Wall clock, launch to finish | 7m 01s | 3m 53s |
| Time inside the workflow node | 6m 50s | 3m 30s |
| Time waiting on the model | 403.3 s (98% of the node) | 164.6 s (78% of the node) |
| Time running tools | 3.6 s | 42.3 s |
| Output speed (output tokens ÷ model time) | 21.5 tokens/s | 225.4 tokens/s |

Claude Haiku 5.5 generated text about 10.5× faster, but
its run was only 1.8× quicker overall, because it also wrote
4.3× as many tokens and spent 42.3 s running tools.

## Effort and tokens

| | Inkling-2-mini | Claude Haiku 5.5 |
|---|---|---|
| Model calls | 11 | 24 |
| Tool calls | 11 (1 failed) | 34 (0 failed) |
| Tools used | bash 10, structured_output 1 | Bash 11, Write 11, Edit 7, Read 3, PowerShell 1, StructuredOutput 1 |
| Tools the harness offered | read, bash, edit, write, structured_output | Claude Code's built-in set |
| Prompt tokens, all calls | 145,850 | 1,536,206 |
| of which read from cache | 133,722 | 1,472,245 |
| of which written to cache | 0 | 54,365 |
| of which uncached | 12,128 | 9,596 |
| Size of the first prompt | 8,470 | 36,491 |
| Largest prompt | 18,109 | 79,686 |
| Output tokens | 8,675 | 37,108 |
| of which reasoning | 746 | 14,641 |
| API cost | $0.00 | $0.045 |

The first prompt is the fixed overhead each harness sends before any work: its system
prompt, its tool definitions and the work order. Claude Code's is about
4.3× the size of Pi's, and Claude Haiku 5.5 made 2.2× as many calls. Together
those explain most of its 10.5× larger prompt total, 96% of which was read from cache.

## What each model wrote

| | Inkling-2-mini | Claude Haiku 5.5 |
|---|---|---|
| Commits | 1 | 3 |
| Files | 7 | 9 |
| App code, non-blank lines (JS + CSS + HTML) | 344 (177 + 135 + 32) | 508 (270 + 196 + 42) |
| Test code, non-blank lines | 67 | 128 |
| README, non-blank lines | 19 | 65 |
| Bytes shipped to the browser | 10,554 | 14,393 |
| Dependencies | 0 | 0 |
| URLs to other hosts in shipped code | 0 | 0 |
| Unit tests | 9, all pass | 18, all pass |

How each one checked its own work before declaring it done, from its own report
([Inkling](../logs/inkling/implementation.md), [Haiku](../logs/haiku/implementation.md)):

- **Inkling-2-mini** ran its unit tests, syntax-checked both modules and confirmed the
  server returned the page. It did not open the app in a browser. One tool call failed
  (a test command that pointed at a folder) and it corrected the command on the next call.
- **Claude Haiku 5.5** did the same and also drove the page in headless Chrome over the
  DevTools protocol with a scenario script of its own, then fixed what that turned up
  (a missing favicon that logged a console error).

The apps are on their own branches:
`build/inkling-2-mini` and `build/haiku-5-5`.

## How the comparison was run

- **Same workflow.** The bundled `archon-implement`: one loop node that gets up to
  5 fresh sessions to build the work, commit it and declare a structured verdict.
- **Same input.** [`BRIEF.md`](../BRIEF.md), passed as the workflow's `work` input.
  Both runs started from the same empty commit (`baseline`), each in its own git worktree.
- **One model per run.** Each run loaded a config layer
  ([`configs/inkling.yaml`](../configs/inkling.yaml), [`configs/haiku.yaml`](../configs/haiku.yaml))
  that binds the default assistant and every Archon tier to the one model. Pi's
  extensions were switched off and Claude Code loaded no settings files, so no
  plugins, skills or custom agents reached either model. Claude Code loaded
  0 instruction files and Pi loaded 1 (see Caveats).
- **Checked afterwards from each agent's own log.** Pi recorded 11 calls,
  all to `strata/inkling-2-mini-sq-20`, and Strata's own request counter rose
  by 11 (304 to 315) between the snapshots taken just before the launch and after the run. Claude Code recorded 24 requests, all to
  `claude-haiku-5-5`, with no subagent turns.
- **Same grading.** [`harness/grade.mjs`](../harness/grade.mjs) exports each branch and
  runs the app's own tests, the acceptance suite and the screenshot capture.

## Caveats

- **One run each.** There is no repeat, so no measure of run-to-run variation.
- **The harness differs as well as the model.** Pi and Claude Code send different
  system prompts and offer different tools, so this compares two model-plus-harness
  stacks. That is the intended comparison, but the gap is not down to the models alone.
- **Reasoning.** Claude Haiku 5.5 ran with Claude Code's default thinking and spent
  39% of its output tokens on it. Pi's thinking level for Inkling-2-mini was off, which
  is how the model is registered, and Pi counted 746 reasoning tokens.
- **An advisor tool was offered to Claude Haiku 5.5 and never used.** Claude Code attaches a
  deferred advisor tool that names a larger model to its requests. It was called
  0 times: all 24 requests and all billed usage are Claude Haiku 5.5.
- **A small personal `AGENTS.md`** (four lines about an unrelated skill) sits in a parent
  folder of the worktrees, and Pi put it in Inkling-2-mini's system prompt. Claude Code
  loaded no instruction files for Claude Haiku 5.5.
- **The runs overlapped in time** on one machine. One used the local GPU and the other
  the network, so they competed for little, but not for nothing.
- **Cost** is the figure Claude Code reported for the session. The local run's
  electricity and hardware are not counted.
- **Earlier attempts.** 2 launches failed before any model call (a missing branch in Archon's managed
  clone), and 1 Claude Haiku 5.5 run was cancelled about a minute in and discarded, because Claude Code
  had picked up a personal `CLAUDE.md` that the other run did not get. Their records are in
  [`logs/earlier-attempts`](../logs/earlier-attempts).
- **Commit ids.** The Claude Haiku 5.5 branch was re-committed with a no-reply author email
  before publishing, so its commit ids differ from the ones in its own report. The file
  contents are identical.

## Evidence

- [`metrics.json`](metrics.json): every figure above.
- [`logs/`](../logs): each run's Archon transcript, run record, events, its own
  implementation report and a per-call summary of the agent's session log. Home paths,
  the machine name and account names are replaced with placeholders.
- [`acceptance/`](acceptance) and [`unit-tests/`](unit-tests): grading output.
- [`screenshots/full`](screenshots/full): the original 2× captures.

Hardware for the local run: RTX 5060 Ti (15.9 GiB), serving `inkling-2-mini-sq-20` through Strata.
