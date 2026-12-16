# Local models vs Claude Haiku 5.5, through one Archon workflow

Each comparison here gives a local model and Claude Haiku 5.5 the same job: build the
same simple TODO web app, unattended, with the same Archon workflow and the same work
order. The local model is served by Strata and driven through the Pi client. Haiku is
driven through the Claude Code CLI.

| Comparison | Report | App branches |
|---|---|---|
| Inkling-2-mini vs Haiku 5.5 | [`report/REPORT.md`](report/REPORT.md) | `build/inkling-2-mini`, `build/haiku-5-5` |
| Qwen4-35B-A3B vs Haiku 5.5 | [`comparisons/qwen4-vs-haiku/report/REPORT.md`](comparisons/qwen4-vs-haiku/report/REPORT.md) | `build/round-2/qwen4-35b-a3b`, `build/round-2/haiku-5-5` |
| Qwen3.8-Flash-Next vs Haiku 5.5 | [`comparisons/qwen3.8-flash-vs-haiku/report/REPORT.md`](comparisons/qwen3.8-flash-vs-haiku/report/REPORT.md) | `build/round-3/qwen3.8-flash-next`, `build/round-3/haiku-5-5` |

Haiku built its app again for each comparison, so there are six separate apps, each on
its own branch and each started from the empty `baseline` branch. The third report also
sets all the runs side by side.

## Inkling-2-mini vs Haiku 5.5

![Inkling-2-mini and Haiku 5.5 home screens](report/screenshots/side-by-side.png)

## Qwen4-35B-A3B vs Haiku 5.5

![Qwen4-35B-A3B and Haiku 5.5 home screens](comparisons/qwen4-vs-haiku/report/screenshots/side-by-side.png)

## Qwen3.8-Flash-Next vs Haiku 5.5

![Qwen3.8-Flash-Next and Haiku 5.5 home screens](comparisons/qwen3.8-flash-vs-haiku/report/screenshots/side-by-side.png)

## What is here

The first comparison's files are at the root. The others are under
[`comparisons`](comparisons), laid out the same way.

| Path | What it is |
|---|---|
| `report/` | The report, `metrics.json` with its figures, grading output and screenshots |
| `logs/` | Each run's Archon transcript, run record and reports, with personal details replaced |
| `runs.json` | Which run, branch and config belongs to which model |
| [`prompt.txt`](prompt.txt) | The original request for the first comparison |
| [`BRIEF.md`](BRIEF.md) | The work order every model was given |
| [`configs`](configs) | The Archon config layers that pin a run to one model |
| [`harness`](harness) | The grading and reporting scripts |

## How the runs were launched

From this repository, once per model, changing the branch and the config:

```sh
archon workflow run archon-implement \
  --branch build/inkling-2-mini --from origin/baseline \
  --config configs/inkling.yaml --input-file work=BRIEF.md --detach
```

`archon-implement` is one of Archon's bundled workflows: a single loop node that builds
the work, commits it and declares a structured verdict. The launches here also passed
`--project` with this repository's registered name, because Archon had registered the
project from its own managed clone.

## Re-running the grading

The grading needs this repository with its other branches, Node 24, `tar` and a Chromium
download:

```sh
for b in baseline build/inkling-2-mini build/haiku-5-5 build/round-2/qwen4-35b-a3b \
  build/round-2/haiku-5-5 build/round-3/qwen3.8-flash-next build/round-3/haiku-5-5; do
  git fetch origin "$b:$b"
done
cd harness && npm ci && npx playwright install chromium && cd ..
```

For the first comparison:

```sh
node harness/grade.mjs      # unit tests, acceptance suite and screenshots, per branch
node harness/metrics.mjs    # report/metrics.json
node harness/report.mjs     # report/REPORT.md
```

For the others, the same scripts take the comparison's folder. The image step needs Python
with Pillow:

```sh
c=comparisons/qwen4-vs-haiku      # or comparisons/qwen3.8-flash-vs-haiku
node harness/grade.mjs $c
node harness/metrics.mjs $c
python harness/images.py $c
node $c/report.mjs
```

Two scripts read outside the repository, on the machine the runs happened on.
`harness/gather-logs.mjs` copies the logs out of Archon's home and replaces home paths,
the machine name and account names with placeholders. `harness/strata-accounting.mjs`
reads Strata's engine log to separate a run's requests from any other program's.

## Private details check

`.githooks/pre-commit` refuses a commit whose staged text files contain the local user
name, the global git email or a U+FFFD character. Turn it on with:

```sh
git config core.hooksPath .githooks
```
