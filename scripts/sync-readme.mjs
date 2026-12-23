#!/usr/bin/env node
/**
 * Sync README tool entries to the collectiveai.tools backend.
 *
 * Run by .github/workflows/sync-readme.yml on every push to main that
 * touches README.md. Can also be run locally for a dry run.
 *
 * Environment:
 *   COLLECTIVE_SYNC_URL     Backend sync endpoint (required).
 *   COLLECTIVE_SYNC_SECRET  Shared secret, sent as `x-sync-secret` (required).
 *   SYNC_DIFF_BASE          Optional git ref; only tool lines added
 *                           between this ref and HEAD are sent. Empty or
 *                           all-zeros means a full sync of every tool.
 *   SYNC_DRY_RUN            "true" sends dryRun: true so the backend
 *                           validates without writing.
 *   SYNC_README_PATH        Optional README path (default: README.md).
 *
 * Payload: POST { items, dryRun } where items are
 * { name, url, description, category, pricingTag, flags }.
 *
 * The secret and the endpoint URL are never logged. Exits non-zero on
 * missing configuration, network failure, or a non-2xx response.
 * If a diff contains no new tool lines, nothing is POSTed (an empty
 * payload must never be mistaken for "delete everything").
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReadmeFile } from './parse-readme-tools.mjs';

const REQUEST_TIMEOUT_MS = 30_000;

function redact(text, secrets) {
  let out = String(text);
  for (const secret of secrets) {
    if (secret) out = out.split(secret).join('[redacted]');
  }
  return out;
}

export async function syncReadme(env = process.env, fetchImpl = fetch) {
  const url = env.COLLECTIVE_SYNC_URL;
  const secret = env.COLLECTIVE_SYNC_SECRET;
  const missing = [
    !url && 'COLLECTIVE_SYNC_URL',
    !secret && 'COLLECTIVE_SYNC_SECRET',
  ].filter(Boolean);
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}`
    );
  }

  const dryRun = env.SYNC_DRY_RUN === 'true';
  const { items, warnings, diffBase } = parseReadmeFile({
    readmePath: env.SYNC_README_PATH || 'README.md',
    diffBase: env.SYNC_DIFF_BASE || null,
  });

  const scope = diffBase ? `added since ${diffBase}` : 'full README';
  console.log(
    `Parsed ${items.length} tool(s) (${scope}), ${warnings.length} warning(s), dryRun=${dryRun}`
  );
  for (const warning of warnings) {
    console.log(`  warning line ${warning.line}: ${warning.message}`);
  }

  if (items.length === 0) {
    console.log('No tool lines to sync; skipping POST.');
    return { items: 0, warnings: warnings.length, dryRun, skipped: true };
  }

  let response;
  try {
    response = await fetchImpl(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-sync-secret': secret,
      },
      body: JSON.stringify({ items, dryRun }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    throw new Error(
      `Sync request failed: ${redact(error.message, [url, secret])}`
    );
  }

  const bodyText = await response.text().catch(() => '');
  if (!response.ok) {
    throw new Error(
      `Sync endpoint returned HTTP ${response.status}: ${redact(bodyText.slice(0, 500), [url, secret])}`
    );
  }

  let summary = bodyText.slice(0, 500);
  try {
    summary = JSON.stringify(JSON.parse(bodyText));
  } catch {
    // Non-JSON success body; print as-is (truncated, redacted).
  }
  console.log(
    `Synced ${items.length} tool(s), HTTP ${response.status}, dryRun=${dryRun}` +
      (summary ? `, response: ${redact(summary, [url, secret])}` : '')
  );
  return {
    items: items.length,
    warnings: warnings.length,
    dryRun,
    skipped: false,
  };
}

const isMain =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  syncReadme().catch(error => {
    console.error(`sync-readme: ${error.message}`);
    process.exitCode = 1;
  });
}
