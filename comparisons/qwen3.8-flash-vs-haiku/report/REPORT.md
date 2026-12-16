# Qwen3.8-Flash-Next vs Claude Haiku 5.5: one Archon workflow, one work order, two TODO apps

This is the third comparison in this repository, after
[Inkling-2-mini](../../../report/REPORT.md) and [Qwen4-35B-A3B](../../qwen4-vs-haiku/report/REPORT.md). It uses the same Archon
workflow (`archon-implement`), the same work order ([`BRIEF.md`](../../../BRIEF.md)) and the same grading.
Both apps here are new builds. Qwen3.8-Flash-Next (IQ3_S build) ran on a local GPU
(Strata → Pi → Archon). Claude Haiku 5.5 ran in the cloud
(Anthropic API → Claude Code CLI → Archon).

**Both finished in one session, both apps work, and both scored 48 of 49.** Each missed the
same check, colour contrast. Claude Haiku 5.5 took 2m 55s and cost $0.045.
Qwen3.8-Flash-Next took 109m 30s at no API cost, but about 45 minutes of that was spent
queueing behind another program that was using the same model. Without the queueing it
would have taken about 64 minutes.

![Both home screens side by side](screenshots/side-by-side.png)

## Headline numbers

| | Qwen3.8-Flash-Next | Claude Haiku 5.5 |
|---|---|---|
| Held-out acceptance checks passed | **48 / 49** | **48 / 49** |
| Wall-clock time for the run | **109m 30s** | **2m 55s** |
| Wall clock without queueing (estimate) | **64m 02s** | no queueing |
| API cost | **$0.00** (local; electricity not measured) | **$0.045** (as reported by Claude Code) |
| Output speed | 12.7 tokens/s | 230.1 tokens/s |
| Sessions used (of 5 allowed) | 1 | 1 |
| Its own unit tests | 24 / 24 pass | 16 / 16 pass |

## Home screens

Each app was loaded in headless Chromium at 1280×800 and seeded with the same five
todos, two of them completed.

| Qwen3.8-Flash-Next | Claude Haiku 5.5 |
|---|---|
| ![Qwen3.8-Flash-Next home screen](screenshots/qwen3.8-flash-home.png) | ![Claude Haiku 5.5 home screen](screenshots/haiku-home.png) |
| ![Qwen3.8-Flash-Next empty state](screenshots/qwen3.8-flash-empty.png) | ![Claude Haiku 5.5 empty state](screenshots/haiku-empty.png) |

At phone width (390px):

| Qwen3.8-Flash-Next | Claude Haiku 5.5 |
|---|---|
| <img src="screenshots/qwen3.8-flash-mobile.png" alt="Qwen3.8-Flash-Next at phone width" width="300"> | <img src="screenshots/haiku-mobile.png" alt="Claude Haiku 5.5 at phone width" width="300"> |

## Correctness

The acceptance suite ([`harness/acceptance.mjs`](../../../harness/acceptance.mjs)) was held out: neither model was
given it, and neither run's transcript mentions it.

| | Qwen3.8-Flash-Next | Claude Haiku 5.5 |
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
| Accessibility | 1 / 2 | 1 / 2 |
| **Total** | **48 / 49** | **48 / 49** |
| axe-core accessibility violations | 1 | 2 |
| Required `data-testid` hooks present | 13 / 13 | 13 / 13 |
| Run declared itself green | yes | yes |

Both apps failed `Accessibility: axe-core finds no violations (empty and populated)`, for text that is
too faint against its background. The standard asks for a ratio of at least 4.5 to 1.

- **Qwen3.8-Flash-Next:** the dimmed text of completed todos, at 2.6 to 1.
- **Claude Haiku 5.5:** the dimmed text of completed todos, at 2.42 to 1, and the footer's counter
  and buttons, which just miss at 4.45 to 1.

The scanner's count flatters Qwen3.8-Flash-Next. It cannot measure text over a gradient, which
is what Qwen3.8-Flash-Next's footer sits on. Worked out from the colours in its stylesheet,
the footer's counter and unselected filters also miss at 4.27 to 1, and the hint line
under them is at 2.3 to 1.

**A fix to the suite.** The first grading gave Claude Haiku 5.5 47, because the check that
every control has an accessible name misread a name containing a colon. The name was
there, so the check was corrected. All six apps from the three comparisons were then
graded again with the corrected suite, and no earlier score changed.

## Speed

| | Qwen3.8-Flash-Next | Claude Haiku 5.5 |
|---|---|---|
| Wall clock, launch to finish | 109m 30s | 2m 55s |
| Time inside the workflow node | 109m 19s | 2m 39s |
| Time waiting on the model | 3,791.9 s (58% of the node) | 142.8 s (90% of the node) |
| Time queued behind other requests | 2,728.1 s (42% of the node) | none |
| Time running tools | 37.1 s | 15.5 s |
| Output speed (output tokens ÷ model time) | 12.7 tokens/s | 230.1 tokens/s |

Strata answers one request at a time. While Qwen3.8-Flash-Next was building, another program
on the same PC sent the model 25 requests of its own, and the run waited for each. The
engine logs every request, so the two can be separated: the model spent
3,791.9 s on this run and 2,737.8 s on the others. The output speed above uses only the
run's own time. The estimate without queueing is the measured time minus the queueing,
so it ignores any smaller effect of sharing the GPU's cache.

- **Qwen3.8-Flash-Next thought hardest at the start.** Its longest response was 7,883 tokens, of
  which 7,667 were reasoning, and took 13m 25s before the first file was written.
- **The first prompt took 204 s to read**: 7,980 tokens at 39.1 tokens/s.

## Effort and tokens

| | Qwen3.8-Flash-Next | Claude Haiku 5.5 |
|---|---|---|
| Model calls | 45 | 23 |
| Tool calls | 49 (0 failed) | 26 (0 failed) |
| Tools used | bash 21, write 17, edit 9, read 1, structured_output 1 | Bash 9, Write 9, Edit 5, Read 2, StructuredOutput 1 |
| Tools the harness offered | read, bash, edit, write, structured_output | Claude Code's built-in set |
| Prompt tokens, all calls | 1,802,664 | 1,354,560 |
| of which read from cache | 1,783,630 | 1,270,273 |
| of which written to cache | 0 | 74,693 |
| of which uncached | 19,034 | 9,594 |
| Size of the first prompt | 7,980 | 36,534 |
| Largest prompt | 63,058 | 74,695 |
| Output tokens | 48,329 | 32,864 |
| of which reasoning | 22,372 | 13,039 |
| API cost | $0.00 | $0.045 |

## What each model wrote

| | Qwen3.8-Flash-Next | Claude Haiku 5.5 |
|---|---|---|
| Commits | 1 | 2 |
| Files | 10 | 7 |
| App code, non-blank lines (JS + CSS + HTML) | 556 (283 + 217 + 56) | 552 (294 + 211 + 47) |
| Test code, non-blank lines | 206 | 123 |
| README, non-blank lines | 62 | 79 |
| Bytes shipped to the browser | 15,798 | 14,904 |
| Dependencies | 0 | 0 |
| URLs to other hosts in shipped code | 0 | 0 |
| Unit tests | 24, all pass | 16, all pass |

How each one checked its own work before declaring it done, from the transcripts and
their own reports ([Qwen3.8](../logs/qwen3.8-flash/implementation.md), [Haiku](../logs/haiku/implementation.md)):

- **Qwen3.8-Flash-Next** wrote 24 unit tests, then two browser scripts of its own for headless Chrome:
  one for every numbered behaviour, and one that used real keyboard and mouse events. It
  took no screenshots, and did not check contrast.
- **Claude Haiku 5.5** wrote 16 unit tests, ran a browser script of its own in headless Edge, and
  looked at desktop and phone screenshots. It did not check contrast either.

The apps are on their own branches:
`build/round-3/qwen3.8-flash-next` and `build/round-3/haiku-5-5`.

## All three comparisons

### The local models

| | Inkling-2-mini | Qwen4-35B-A3B | Qwen3.8-Flash-Next |
|---|---|---|---|
| Acceptance checks | 48 / 49 | 48 / 49 | 48 / 49 |
| What it missed | colour contrast | completed todos look the same as active ones | colour contrast |
| Wall clock | 7m 01s | 44m 20s | 109m 30s (about 64m 02s without queueing) |
| Output speed | 21.5 tokens/s | 14 tokens/s | 12.7 tokens/s |
| Output tokens | 8,675 | 36,565 | 48,329 |
| of which reasoning | 746 | 21,935 | 22,372 |
| Model calls | 11 | 21 | 45 |
| Unit tests written | 9 | 14 | 24 |
| App code, non-blank lines | 344 | 424 | 556 |

Pi ran Inkling-2-mini with thinking off and both Qwen models with thinking at `medium`, as
each was set up on this PC, so this is not a like-for-like race.

### Claude Haiku 5.5, three times

| | First | Second | Third |
|---|---|---|---|
| Acceptance checks | 49 / 49 | 49 / 49 | 48 / 49 |
| Wall clock | 3m 53s | 3m 15s | 2m 55s |
| Output tokens | 37,108 | 35,399 | 32,864 |
| Unit tests written | 18 | 14 | 16 |
| App code, non-blank lines | 508 | 535 | 552 |
| API cost | $0.045 | $0.048 | $0.045 |

The same model with the same input scored 49, 49, 48. A one-check gap between two models
here is therefore within what a single model varies by.

## How the comparison was run

- **Same workflow.** The bundled `archon-implement`: one loop node that gets up to
  5 fresh sessions to build the work, commit it and declare a structured verdict.
- **Same input.** Both runs started from the same empty commit (`baseline`), each in its own
  git worktree.
- **One model per run.** Each run loaded a config layer
  ([`configs/qwen3.8-flash.yaml`](../../../configs/qwen3.8-flash.yaml), [`configs/haiku.yaml`](../../../configs/haiku.yaml))
  that binds the default assistant and every Archon tier to the one model. Pi's
  extensions were off and Claude Code loaded no settings files.
- **Checked afterwards from each agent's own log.** Pi recorded 45 calls, all to
  `strata/qwen3.8-flash-next-iq3_s`. Each one matches a request in Strata's engine log.
  Strata's counter rose by 70: those 45 and the other program's 25. Claude Code
  recorded 23 requests, all to `claude-haiku-5-5`, with no subagent turns.

## Caveats

- **The local model was shared during the run**, as described under Speed. Treat its
  times as less certain than those in the first two comparisons.
- **One run each**, apart from Claude Haiku 5.5's three across the comparisons.
- **The harness differs as well as the model.** Pi and Claude Code send different system
  prompts and offer different tools.
- **The local speed is for this PC as it was set up, not the model's best.** The GPU's
  expert cache held 1,929 slots (3.71 GiB), and a second local model server was loaded on the same PC.
- **An advisor tool naming a larger model was offered to Claude Haiku 5.5 and never used.** All
  billed usage is Claude Haiku 5.5.
- **A small personal `AGENTS.md`** (four lines about an unrelated skill) was in
  Qwen3.8-Flash-Next's system prompt and not in Claude Haiku 5.5's, as in the other comparisons.
- **Cost** is the figure Claude Code reported. The local run's electricity and hardware
  are not counted.

## Evidence

- [`metrics.json`](metrics.json): the figures in this comparison's tables.
- [`logs/`](../logs): each run's Archon transcript, run record, events, own report and a
  per-call summary of the agent's session log. [`logs/strata`](../logs/strata) has Strata's counters, the
  queue accounting and the engine's line for every request. Home paths, the machine name
  and account names are replaced with placeholders.
- [`acceptance/`](acceptance) and [`unit-tests/`](unit-tests): grading output.
- [`screenshots/full`](screenshots/full): the original 2× captures.

Hardware for the local run: RTX 5060 Ti (15.9 GiB), serving `qwen3.8-flash-next-iq3_s` through Strata.
