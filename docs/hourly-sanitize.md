# Hourly enrichment (sanitize) automation

Keeps logos and MCP GitHub stars filling in without manual curls. A
GitHub Action in this repo calls the backend sanitize endpoint once an
hour with the `enrich` + `mcp-github` actions (batch limit 500). Both
actions are idempotent and fill-empty only, so once counts reach zero
the hourly run is a cheap no-op that also picks up new listings.

```
schedule (hourly) / manual dispatch
  -> .github/workflows/sanitize.yml
       -> POST https://app.collectiveai.tools/api/admin/sanitize
          header: x-sync-secret: COLLECTIVE_SYNC_SECRET
          body:   { dryRun: false, actions: ["enrich", "mcp-github"], limit: 500 }
```

## Setup (one-time, manual)

Muse's GitHub App cannot push workflow files, so paste this yourself:
create `.github/workflows/sanitize.yml` on `main` with exactly:

```yaml
name: Hourly sanitize (enrichment)

on:
  schedule:
    - cron: '17 * * * *' # hourly, off the top of the hour
  workflow_dispatch:

permissions:
  contents: read

concurrency:
  group: hourly-sanitize
  cancel-in-progress: false

jobs:
  sanitize:
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps:
      - name: Enrich logos + MCP GitHub stars
        env:
          COLLECTIVE_SYNC_SECRET: ${{ secrets.COLLECTIVE_SYNC_SECRET }}
        run: |
          set -euo pipefail
          response=$(curl -sS -w '\n%{http_code}' -X POST \
            https://app.collectiveai.tools/api/admin/sanitize \
            -H 'content-type: application/json' \
            -H "x-sync-secret: $COLLECTIVE_SYNC_SECRET" \
            -d '{"dryRun":false,"actions":["enrich","mcp-github"],"limit":500}')
          body=$(printf '%s' "$response" | sed '$d')
          status=$(printf '%s' "$response" | tail -n 1)
          echo "HTTP $status"
          echo "$body" | head -c 4000
          echo
          if [ "$status" != "200" ]; then
            echo "::error::Sanitize failed with HTTP $status"
            exit 1
          fi
          echo "$body" | python3 -c '
          import json, sys
          d = json.load(sys.stdin)
          e = d["actions"].get("enrich", {})
          m = d["actions"].get("mcp-github", {})
          print("enrich: missingLogo", e.get("missingLogo"),
                "attempted", e.get("attempted"), "done", e.get("done"),
                "failed", e.get("failed"))
          print("mcp-github: withoutStars", m.get("mcpWithoutStars"),
                "attempted", m.get("attempted"), "updated", m.get("updated"),
                "rateLimited", m.get("rateLimited"))
          '
```

No new secret needed: it reuses `COLLECTIVE_SYNC_SECRET` from the
README sync workflow (Settings → Secrets and variables → Actions).
The secret travels in the `x-sync-secret` header only, never the URL.

## Optional but recommended: backend `GITHUB_TOKEN`

Without a token, GitHub allows 60 API calls/hour per IP, so
`mcp-github` fills ~60 MCP star counts per hourly run and then stops
cleanly (`rateLimited: true` in the log — expected, not an error).

To finish in one or two runs instead:

1. GitHub → Settings → Developer settings → Fine-grained tokens →
   generate a token with **public repository read-only** access
   (no write permissions needed).
2. Set it as env `GITHUB_TOKEN` on the **backend host** (same place as
   `SYNC_SECRET`), then redeploy/restart the backend.
3. Quota becomes 5,000/hr; the next hourly run fills the rest.

Never commit the token or paste it in chat/issues. Logos (`enrich`)
don't use the GitHub API quota either way.

## Notes

- `limit: 500` is the backend batch cap; each run attempts up to 500
  logo enrichments + 500 MCP GitHub lookups.
- Some logos will always fail (dead sites, no favicon/OG image). Those
  listings keep `enrichmentStatus: failed` and the UI falls back to a
  monogram; the missing count may never hit exactly zero.
- Dedupe/tags/pricing/removal actions are deliberately **not** in the
  hourly job — those stay manual, dry-run first. See backend README
  "Data sanitize".
- To pause automation: Actions tab → "Hourly sanitize (enrichment)" →
  ⋯ → Disable workflow.
