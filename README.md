# Inkling-2-mini vs Claude Haiku 5.5, through one Archon workflow

Two models were each asked to build the same simple TODO web app, unattended, by the
same Archon workflow from the same work order:

- **Inkling-2-mini**, served locally by Strata, driven through the Pi client.
- **Claude Haiku 5.5**, driven through the Claude Code CLI.

**The results are in [`report/REPORT.md`](report/REPORT.md).**

![Both home screens side by side](report/screenshots/side-by-side.png)

## What is here

| Path | What it is |
|---|---|
| [`report/REPORT.md`](report/REPORT.md) | The comparison: correctness, speed, tokens, cost, code and caveats |
| [`report/metrics.json`](report/metrics.json) | Every figure in the report |
| [`report/screenshots`](report/screenshots) | Home screens of both apps, post-sized, with the 2× originals under `full/` |
| [`prompt.txt`](prompt.txt) | The original request for this comparison |
| [`BRIEF.md`](BRIEF.md) | The work order both models were given |
| [`configs`](configs) | The Archon config layer that pins each run to one model |
| [`runs.json`](runs.json) | Which run, branch and config belongs to which model |
| [`logs`](logs) | Each run's Archon transcript, run record and reports, with personal details replaced |
| [`harness`](harness) | The grading and reporting scripts |

The two apps live on their own branches, `build/inkling-2-mini` and `build/haiku-5-5`,
both cut from the empty `baseline` branch.

## How the runs were launched

From this repository, once per model:

```sh
archon workflow run archon-implement \
  --branch build/inkling-2-mini --from origin/baseline \
  --config configs/inkling.yaml --input-file work=BRIEF.md --detach

archon workflow run archon-implement \
  --branch build/haiku-5-5 --from origin/baseline \
  --config configs/haiku.yaml --input-file work=BRIEF.md --detach
```

`archon-implement` is one of Archon's bundled workflows: a single loop node that builds
the work, commits it and declares a structured verdict. The launches here also passed
`--project` with this repository's registered name, because Archon had registered the
project from its own managed clone.

## Re-running the grading

The grading needs this repository with its three other branches, Node 24, `tar` and a
Chromium download:

```sh
git fetch origin baseline:baseline build/inkling-2-mini:build/inkling-2-mini build/haiku-5-5:build/haiku-5-5
cd harness && npm ci && npx playwright install chromium && cd ..
node harness/grade.mjs      # unit tests, acceptance suite and screenshots, per branch
node harness/metrics.mjs    # report/metrics.json
node harness/report.mjs     # report/REPORT.md
```

`harness/gather-logs.mjs` is the one script that reads outside the repository. It copies
the logs out of Archon's home on the machine the runs happened on, and replaces home
paths, the machine name and account names with placeholders.

## Private details check

`.githooks/pre-commit` refuses a commit whose staged text files contain the local user
name, the global git email or a U+FFFD character. Turn it on with:

```sh
git config core.hooksPath .githooks
```
