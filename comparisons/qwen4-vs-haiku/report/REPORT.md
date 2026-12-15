# Qwen4-35B-A3B vs Claude Haiku 5.5: one Archon workflow, one work order, two TODO apps

This is the second comparison in this repository. It repeats the
[first one](../../../report/REPORT.md) with a different local model: same Archon workflow
(`archon-implement`), same work order ([`BRIEF.md`](../../../BRIEF.md)), same grading. Both apps
here are new builds, Claude Haiku 5.5's included. Qwen4-35B-A3B ran on a local GPU
(Strata → Pi → Archon). Claude Haiku 5.5 ran in the cloud
(Anthropic API → Claude Code CLI → Archon).

**Both finished in one session and every function works in both apps, but Qwen4-35B-A3B's
list is visibly unstyled.** Claude Haiku 5.5 passed 49 of 49 held-out browser checks in
3m 15s for $0.048. Qwen4-35B-A3B passed 48 of 49 in 44m 20s, at no
API cost.

![Both home screens side by side](screenshots/side-by-side.png)

## Headline numbers

| | Qwen4-35B-A3B | Claude Haiku 5.5 |
|---|---|---|
| Held-out acceptance checks passed | **48 / 49** | **49 / 49** |
| Wall-clock time for the run | **44m 20s** | **3m 15s** |
| API cost | **$0.00** (local; electricity not measured) | **$0.048** (as reported by Claude Code) |
| Output speed | 14 tokens/s | 236 tokens/s |
| Sessions used (of 5 allowed) | 1 | 1 |
| Its own unit tests | 14 / 14 pass | 14 / 14 pass |

## Home screens

Each app was loaded in headless Chromium at 1280×800 and seeded with the same five
todos, two of them completed.

| Qwen4-35B-A3B | Claude Haiku 5.5 |
|---|---|
| ![Qwen4-35B-A3B home screen](screenshots/qwen4-home.png) | ![Claude Haiku 5.5 home screen](screenshots/haiku-home.png) |
| ![Qwen4-35B-A3B empty state](screenshots/qwen4-empty.png) | ![Claude Haiku 5.5 empty state](screenshots/haiku-empty.png) |

At phone width (390px):

| Qwen4-35B-A3B | Claude Haiku 5.5 |
|---|---|
| <img src="screenshots/qwen4-mobile.png" alt="Qwen4-35B-A3B at phone width" width="300"> | <img src="screenshots/haiku-mobile.png" alt="Claude Haiku 5.5 at phone width" width="300"> |

## Correctness

The acceptance suite ([`harness/acceptance.mjs`](../../../harness/acceptance.mjs)) is the one used in the
first comparison. It was held out: neither model was given it, and neither run's
transcript mentions it.

| | Qwen4-35B-A3B | Claude Haiku 5.5 |
|---|---|---|
| Load | 4 / 4 | 4 / 4 |
| Empty state | 3 / 3 | 3 / 3 |
| Add | 7 / 7 | 7 / 7 |
| Toggle | 3 / 4 | 4 / 4 |
| Edit | 6 / 6 | 6 / 6 |
| Delete | 1 / 1 | 1 / 1 |
| Filter | 6 / 6 | 6 / 6 |
| Counter | 4 / 4 | 4 / 4 |
| Clear completed | 3 / 3 | 3 / 3 |
| Persistence | 3 / 3 | 3 / 3 |
| Keyboard | 4 / 4 | 4 / 4 |
| Layout | 2 / 2 | 2 / 2 |
| Accessibility | 2 / 2 | 2 / 2 |
| **Total** | **48 / 49** | **49 / 49** |
| axe-core accessibility violations | 0 | 0 |
| Required `data-testid` hooks present | 13 / 13 | 13 / 13 |
| Run declared itself green | yes | yes |

### The one miss is a bigger bug than one check suggests

Qwen4-35B-A3B failed `Toggle: a completed todo looks different`. Its stylesheet styles each row
through a `.todo-item` class, but its JavaScript never puts that class on the rows, so
none of those rules apply. Completed todos are not struck through or dimmed, and each
Delete button sits directly against the text instead of at the end of the row.

Adding the class in a scratch copy fixed that check but made another one fail: the
dimmed text then has too little contrast. The score would still have been 48 of 49.

Qwen4-35B-A3B's own report says completed todos are "struck through + dimmed". Its tests could
not have shown otherwise, because none of them looked at appearance.

## Speed

| | Qwen4-35B-A3B | Claude Haiku 5.5 |
|---|---|---|
| Wall clock, launch to finish | 44m 20s | 3m 15s |
| Time inside the workflow node | 44m 08s | 2m 59s |
| Time waiting on the model | 2,615.1 s (99% of the node) | 150 s (84% of the node) |
| Time running tools | 31.5 s | 26.9 s |
| Output speed (output tokens ÷ model time) | 14 tokens/s | 236 tokens/s |

The two models wrote almost the same amount (36,565 and 35,399 output tokens), so the
13.7× difference in run time is nearly all model speed. Two things stood out in
the local run:

- **One response took 16m 20s**, 37% of the whole run. It was 12,396 tokens, of which
  12,305 were reasoning, before the first file was written.
- **The first prompt took 173 s to read**: 7,927 tokens at 45.7 tokens/s. Later prompts
  reused most of what had already been read.

## Effort and tokens

| | Qwen4-35B-A3B | Claude Haiku 5.5 |
|---|---|---|
| Model calls | 21 | 23 |
| Tool calls | 30 (1 failed) | 28 (2 failed) |
| Tools used | bash 11, write 10, edit 6, structured_output 2, read 1 | Bash 12, Write 8, Read 4, Edit 3, StructuredOutput 1 |
| Tools the harness offered | read, bash, edit, write, structured_output | Claude Code's built-in set |
| Prompt tokens, all calls | 716,122 | 1,498,019 |
| of which read from cache | 689,546 | 1,411,180 |
| of which written to cache | 0 | 77,245 |
| of which uncached | 26,576 | 9,594 |
| Size of the first prompt | 7,927 | 36,499 |
| Largest prompt | 48,825 | 77,247 |
| Output tokens | 36,565 | 35,399 |
| of which reasoning | 21,935 | 17,059 |
| API cost | $0.00 | $0.048 |

Qwen4-35B-A3B's failed tool call was its final answer, rejected once for a malformed field and then
resubmitted. Claude Haiku 5.5's two were attempts to open its screenshots at a wrong path.

## What each model wrote

| | Qwen4-35B-A3B | Claude Haiku 5.5 |
|---|---|---|
| Commits | 1 | 3 |
| Files | 8 | 7 |
| App code, non-blank lines (JS + CSS + HTML) | 424 (215 + 169 + 40) | 535 (280 + 212 + 43) |
| Test code, non-blank lines | 111 | 107 |
| README, non-blank lines | 63 | 64 |
| Bytes shipped to the browser | 12,187 | 13,818 |
| Dependencies | 0 | 0 |
| URLs to other hosts in shipped code | 0 | 0 |
| Unit tests | 14, all pass | 14, all pass |

How each one checked its own work before declaring it done, from the transcripts and
their own reports ([Qwen4](../logs/qwen4/implementation.md), [Haiku](../logs/haiku/implementation.md)):

- **Qwen4-35B-A3B** ran its unit tests, then wrote a script that drove the app in headless
  Edge through the `data-testid` hooks. That caught a missing favicon, which it fixed.
  The script checked behaviour only, so the unstyled rows went unnoticed.
- **Claude Haiku 5.5** ran its unit tests and drove the app in headless Chrome with a script of its
  own. It also took desktop and phone screenshots and looked at them.

The apps are on their own branches:
`build/round-2/qwen4-35b-a3b` and `build/round-2/haiku-5-5`.

## Next to the first comparison

| | Inkling-2-mini | Qwen4-35B-A3B | Claude Haiku 5.5, first run | Claude Haiku 5.5, this run |
|---|---|---|---|---|
| Acceptance checks | 48 / 49 | 48 / 49 | 49 / 49 | 49 / 49 |
| Wall clock | 7m 01s | 44m 20s | 3m 53s | 3m 15s |
| Output speed | 21.5 tokens/s | 14 tokens/s | 225.4 tokens/s | 236 tokens/s |
| Output tokens | 8,675 | 36,565 | 37,108 | 35,399 |
| of which reasoning | 746 | 21,935 | 14,641 | 17,059 |
| Model calls | 11 | 21 | 24 | 23 |
| Unit tests written | 9 | 14 | 18 | 14 |
| API cost | $0.00 | $0.00 | $0.045 | $0.048 |

Inkling-2-mini and Qwen4-35B-A3B are not a like-for-like pair: Pi ran Inkling with thinking
off and Qwen4-35B-A3B with thinking at `medium`, as each was set up on this PC.

## How the comparison was run

- **Same workflow.** The bundled `archon-implement`: one loop node that gets up to
  5 fresh sessions to build the work, commit it and declare a structured verdict.
- **Same input.** Both runs started from the same empty commit (`baseline`), each in its own
  git worktree.
- **One model per run.** Each run loaded a config layer
  ([`configs/qwen4.yaml`](../../../configs/qwen4.yaml), [`configs/haiku.yaml`](../../../configs/haiku.yaml))
  that binds the default assistant and every Archon tier to the one model. Pi's
  extensions were off and Claude Code loaded no settings files.
- **Checked afterwards from each agent's own log.** Pi recorded 21 calls, all to
  `strata/qwen4-35b-a3b-compact`, and Strata's own request counter rose by 21
  (9 to 30) between the snapshots before and after the run. Claude Code recorded
  23 requests, all to `claude-haiku-5-5`, with no subagent turns.

## Caveats

- **One run each**, so there is little to say about run-to-run variation. The two
  Claude Haiku 5.5 runs give a hint: 3m 53s and 3m 15s, scoring 49 and 49 of 49.
- **The harness differs as well as the model.** Pi and Claude Code send different system
  prompts and offer different tools.
- **The local speed is for this PC as it was set up, not the model's best.** Only 2,934 of 10,240
  expert slots fitted on the GPU. Strata also warned that the drive reads its lookup
  table slowly (1,006 rows/s) with the current setting, and a second local model server was
  loaded on the same PC.
- **An advisor tool naming a larger model was offered to Claude Haiku 5.5 and never used**, as in
  the first comparison. All billed usage is Claude Haiku 5.5.
- **A small personal `AGENTS.md`** (four lines about an unrelated skill) was again in
  Qwen4-35B-A3B's system prompt and not in Claude Haiku 5.5's.
- **The runs overlapped in time** for about three minutes. One used the local GPU and the
  other the network.
- **Cost** is the figure Claude Code reported. The local run's electricity and hardware
  are not counted.

## Evidence

- [`metrics.json`](metrics.json): the figures in this comparison's tables.
- [`logs/`](../logs): each run's Archon transcript, run record, events, own report and a
  per-call summary of the agent's session log, plus Strata's counters and an engine-log
  excerpt. Home paths, the machine name and account names are replaced with placeholders.
- [`acceptance/`](acceptance) and [`unit-tests/`](unit-tests): grading output.
- [`screenshots/full`](screenshots/full): the original 2× captures.

Hardware for the local run: RTX 5060 Ti (15.9 GiB), serving `qwen4-35b-a3b-compact` through Strata.
