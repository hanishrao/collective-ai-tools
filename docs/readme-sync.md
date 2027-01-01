# README → backend sync pipeline

When a tool is merged into `README.md` on `main`, a GitHub Action parses
the newly added tool lines and POSTs them to the backend sync endpoint,
so the site database stays in step with the README without manual entry.

```
PR merged to main (README.md changed)
  -> .github/workflows/sync-readme.yml
       -> node scripts/sync-readme.mjs
            -> parse added lines (scripts/parse-readme-tools.mjs)
            -> POST { items, dryRun } to COLLECTIVE_SYNC_URL
               header: x-sync-secret: COLLECTIVE_SYNC_SECRET
```

## Pieces

| File                                  | Purpose                                                                            |
| ------------------------------------- | ---------------------------------------------------------------------------------- |
| `scripts/parse-readme-tools.mjs`      | Parser library + CLI. Exports `parseReadmeTools(markdown) -> { items, warnings }`. |
| `scripts/parse-readme-tools.test.mjs` | Vitest unit tests for the parser.                                                  |
| `scripts/sync-readme.mjs`             | Action entry point: parse, POST, print summary, exit non-zero on HTTP error.       |
| `.github/workflows/sync-readme.yml`   | Runs the sync on pushes to `main` that touch `README.md`, plus manual runs.        |

The scripts use only the Node standard library — no `pnpm install` step
in the workflow.

## Payload

```json
{
  "items": [
    {
      "name": "Meshy",
      "url": "https://www.meshy.ai",
      "description": "Create stunning 3D game assets with AI.",
      "category": "3D",
      "pricingTag": "free",
      "flags": ["mcp", "opensource"]
    }
  ],
  "dryRun": false
}
```

Parsing rules:

- Category comes from the nearest preceding `## Category` heading.
- Tool line format: `- [Name](https://…) - Description. \`#paid\` \`#mcp\``
- `#free` / `#freemium` / `#paid` become `pricingTag` (first one wins;
  extras produce a warning). Every other trailing hashtag becomes a
  normalized flag: lowercase, `#open-source` → `opensource`, `#mcp` → `mcp`.
- Table-of-contents anchor links, the `## Pricing` legend, badges and
  relative links are skipped.
- Malformed tool-like lines, missing descriptions and missing pricing
  tags produce **warnings** (printed in the Action log), never a crash.
  A tool with no pricing tag is still sent, with `pricingTag: null`.
- Backticks and links inside a description are preserved; only the
  trailing hashtag cluster is stripped.

## Diff vs full sync

- **Push to main:** the workflow passes `github.event.before` as
  `SYNC_DIFF_BASE`. The parser scans the full README for category
  context but only sends tool lines added between that ref and `HEAD`
  (`git diff --unified=0 <base>...HEAD -- README.md`). Edited lines
  count as added, so fixing a description or pricing tag re-syncs it.
- **Full sync:** if `SYNC_DIFF_BASE` is empty or all zeros (first push),
  every tool in the README is sent. Use this to backfill or repair.
- **Batching:** the backend caps a payload at 500 items, so the script
  sends sequential batches of 100 and aggregates
  created/updated/unchanged/warnings across batches. If a batch fails,
  syncing stops and the log names the failed batch; earlier batches may
  already be applied — re-running is safe (idempotent upsert).
- **Nothing new:** if a README push adds no tool lines (formatting,
  TOC reorder), the script prints "No tool lines to sync" and does not
  POST — an empty payload must never look like "delete everything".

## Secrets (required before the workflow can succeed)

In this repo: **Settings → Secrets and variables → Actions → New
repository secret**, add both:

| Secret                   | Value                                                                                                              |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `COLLECTIVE_SYNC_URL`    | Backend sync endpoint URL (full `https://…` URL).                                                                  |
| `COLLECTIVE_SYNC_SECRET` | Shared secret the backend checks in the `x-sync-secret` header. Must match the backend's configured value exactly. |

The sync script never logs the secret or the endpoint URL, and redacts
both from any error/response text it prints. If a secret is missing the
job fails fast with the variable name (never a value).

## Dry run

- **In GitHub:** Actions → _Sync README tools_ → _Run workflow_ →
  tick **Dry run** (and optionally **Full sync**). The backend receives
  `dryRun: true` and should validate without writing.
- **Locally:**

  ```bash
  # Parse only, no POST:
  node scripts/parse-readme-tools.mjs            # summary + warnings
  node scripts/parse-readme-tools.mjs --json     # full JSON payload items
  node scripts/parse-readme-tools.mjs --diff HEAD~1

  # Full sync script against a real/staging endpoint, dry-run mode:
  COLLECTIVE_SYNC_URL=… COLLECTIVE_SYNC_SECRET=… SYNC_DRY_RUN=true \
    node scripts/sync-readme.mjs
  ```

## Manual workflow setup (if the workflow file is not in the repo)

The Muse GitHub App cannot write `.github/workflows/*`, so if
`sync-readme.yml` is missing after merging, add it by hand — it takes
one minute:

1. On GitHub, open this repo → **Actions** tab → **New workflow** →
   **set up a workflow yourself** (or: **Add file → Create new file**
   and name it `.github/workflows/sync-readme.yml`).
2. Delete the template content and paste the YAML below exactly.
3. Commit directly to `main` (or via a PR from your own account).
4. Add the two secrets above, then run the workflow manually once with
   **Dry run** + **Full sync** ticked to verify the endpoint, and once
   more with only **Full sync** to backfill the database.

```yaml
name: Sync README tools

# When a tool line lands on main via README.md, parse the added lines
# and POST them to the backend sync endpoint so the site database
# stays in step with the README. See docs/readme-sync.md.

on:
  push:
    branches: [main]
    paths: [README.md]
  workflow_dispatch:
    inputs:
      dry_run:
        description: 'Dry run (backend validates, writes nothing)'
        type: boolean
        default: false
      full_sync:
        description: 'Sync every tool in the README, not just recent additions'
        type: boolean
        default: false

permissions:
  contents: read

concurrency:
  group: sync-readme
  cancel-in-progress: false
  # Each push carries its own diff. A newer push cannot recover a skipped one.
  queue: max

jobs:
  sync:
    name: Sync README tools to backend
    runs-on: ubuntu-latest
    steps:
      - name: Checkout code
        uses: actions/checkout@v4
        with:
          # Full history so the diff against github.event.before works.
          fetch-depth: 0

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '22'

      # No dependency install: the sync scripts use only the Node
      # standard library.
      - name: Sync README tools
        env:
          COLLECTIVE_SYNC_URL: ${{ secrets.COLLECTIVE_SYNC_URL }}
          COLLECTIVE_SYNC_SECRET: ${{ secrets.COLLECTIVE_SYNC_SECRET }}
          # On push: only lines added since the previous main head.
          # On manual full sync (or first push): empty = parse everything.
          SYNC_DIFF_BASE: ${{ inputs.full_sync && '' || github.event.before }}
          SYNC_DRY_RUN: ${{ inputs.dry_run && 'true' || 'false' }}
        run: node scripts/sync-readme.mjs
```

## Troubleshooting

- **Job fails with "Missing required environment variable(s)"** — the
  two secrets above are not set (or are set as variables, not secrets).
- **HTTP 401/403** — `COLLECTIVE_SYNC_SECRET` does not match the
  backend's value; rotate both sides together.
- **Warnings in the log** — a merged tool line is missing a pricing tag
  or description. The tool still syncs; fix the README line in a
  follow-up PR and it will re-sync on merge.
- **A tool did not appear** — check the sync run for its merge commit.
  A later push only sends its own diff. If a run was canceled or missed
  an entry, use **Full sync** with **Dry run** to check the current README,
  then run **Full sync** with **Dry run** cleared to backfill the database.
  The [concurrency queue](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/control-workflow-concurrency)
  keeps one sync running and allows up to 100 pending runs. Further runs
  can still be canceled when the queue is full.
