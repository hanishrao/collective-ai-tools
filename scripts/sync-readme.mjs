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
 * The backend caps a payload at 500 items, but it runs on a small box,
 * so items are sent in sequential batches of BATCH_SIZE (100) with a
 * generous per-batch timeout; created/updated/unchanged/warnings
 * are aggregated across batches. If a batch fails, syncing stops and
 * the error names the failed batch (earlier batches may already have
 * been applied; re-running is safe because sync is idempotent upsert).
 *
 * The secret and the endpoint URL are never logged. Exits non-zero on
 * missing configuration, network failure, or a non-2xx response.
 * If a diff contains no new tool lines, nothing is POSTed (an empty
 * payload must never be mistaken for "delete everything").
 */

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseReadmeFile } from './parse-readme-tools.mjs';

export const REQUEST_TIMEOUT_MS = 120_000;
export const BATCH_SIZE = 100;

function redact(text, secrets) {
  let out = String(text);
  for (const secret of secrets) {
    if (secret) out = out.split(secret).join('[redacted]');
  }
  return out;
}

// The parser uses pricingTag: null for tools without a pricing tag.
// Omit the key entirely in the payload instead of sending null, which
// strict backend schemas reject (one untagged tool must not fail a batch).
export function toSyncPayloadItem(item) {
  const { pricingTag, ...rest } = item;
  return pricingTag == null ? rest : { ...rest, pricingTag };
}

export function chunkItems(items, size = BATCH_SIZE) {
  const batches = [];
  for (let i = 0; i < items.length; i += size) {
    batches.push(items.slice(i, i + size));
  }
  return batches;
}

// Backend counts may arrive as numbers or as arrays of entries.
function countOf(value) {
  if (Array.isArray(value)) return value.length;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 0;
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

  const batches = chunkItems(items.map(toSyncPayloadItem));
  const totals = { created: 0, updated: 0, unchanged: 0, warnings: 0 };
  const backendWarnings = [];

  for (let index = 0; index < batches.length; index += 1) {
    const batch = batches[index];
    const label = `batch ${index + 1}/${batches.length} (${batch.length} item(s))`;

    let response;
    try {
      response = await fetchImpl(url, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-sync-secret': secret,
        },
        body: JSON.stringify({ items: batch, dryRun }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      const timedOut =
        error?.name === 'TimeoutError' ||
        error?.name === 'AbortError' ||
        /timeout|aborted/i.test(error?.message || '');
      const detail = timedOut
        ? `timed out after ${REQUEST_TIMEOUT_MS / 1000}s waiting for the backend ` +
          `(it may still be processing; re-running is safe because sync is idempotent)`
        : redact(error.message, [url, secret]);
      throw new Error(
        `Sync request failed on ${label}: ${detail}` +
          (index > 0
            ? ` (${index} earlier batch(es) already applied; re-run to retry)`
            : '')
      );
    }

    const bodyText = await response.text().catch(() => '');
    if (!response.ok) {
      throw new Error(
        `Sync endpoint returned HTTP ${response.status} on ${label}: ${redact(bodyText.slice(0, 500), [url, secret])}` +
          (index > 0
            ? ` (${index} earlier batch(es) already applied; re-run to retry)`
            : '')
      );
    }

    let result = null;
    try {
      result = JSON.parse(bodyText);
    } catch {
      // Non-JSON success body; counts stay at zero for this batch.
    }
    if (result && typeof result === 'object') {
      totals.created += countOf(result.created);
      totals.updated += countOf(result.updated);
      totals.unchanged += countOf(result.unchanged);
      totals.warnings += countOf(result.warnings);
      if (Array.isArray(result.warnings)) {
        backendWarnings.push(...result.warnings);
      }
    }
    console.log(
      `Synced ${label}, HTTP ${response.status}, dryRun=${dryRun}`
    );
  }

  console.log(
    `Synced ${items.length} tool(s) in ${batches.length} batch(es), dryRun=${dryRun}, ` +
      `created=${totals.created}, updated=${totals.updated}, ` +
      `unchanged=${totals.unchanged}, backendWarnings=${totals.warnings}`
  );
  for (const warning of backendWarnings) {
    const text =
      typeof warning === 'string' ? warning : JSON.stringify(warning);
    console.log(`  backend warning: ${redact(text, [url, secret])}`);
  }

  return {
    items: items.length,
    batches: batches.length,
    created: totals.created,
    updated: totals.updated,
    unchanged: totals.unchanged,
    warnings: warnings.length + totals.warnings,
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
