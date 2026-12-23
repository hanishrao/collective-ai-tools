import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  BATCH_SIZE,
  chunkItems,
  syncReadme,
  toSyncPayloadItem,
} from './sync-readme.mjs';

function readmeWithTools(count) {
  const lines = ['# collectiveai.tools', '', '## Developer Tools', ''];
  for (let i = 0; i < count; i += 1) {
    lines.push(
      `- [Tool ${i}](https://tool-${i}.example.com/) - Tool number ${i}. \`#free\``
    );
  }
  const dir = mkdtempSync(path.join(tmpdir(), 'sync-readme-'));
  const readmePath = path.join(dir, 'README.md');
  writeFileSync(readmePath, lines.join('\n'));
  return readmePath;
}

const baseEnv = readmePath => ({
  COLLECTIVE_SYNC_URL: 'https://backend.example.com/api/admin/sync',
  COLLECTIVE_SYNC_SECRET: 'test-secret-value',
  SYNC_README_PATH: readmePath,
});

const jsonResponse = (body, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  text: async () => JSON.stringify(body),
});

describe('chunkItems', () => {
  it('splits into batches of at most BATCH_SIZE', () => {
    const items = Array.from({ length: 1327 }, (_, i) => i);
    const batches = chunkItems(items);
    expect(BATCH_SIZE).toBe(400);
    expect(batches.map(b => b.length)).toEqual([400, 400, 400, 127]);
    expect(batches.flat()).toEqual(items);
  });

  it('returns no batches for no items', () => {
    expect(chunkItems([])).toEqual([]);
  });
});

describe('toSyncPayloadItem', () => {
  it('omits pricingTag when null, keeps it when present', () => {
    const untagged = toSyncPayloadItem({
      name: 'MSG91',
      url: 'https://msg91.example.com',
      pricingTag: null,
      flags: [],
    });
    expect(untagged).not.toHaveProperty('pricingTag');
    expect(untagged.name).toBe('MSG91');

    const tagged = toSyncPayloadItem({
      name: 'Widget',
      url: 'https://widget.example.com',
      pricingTag: 'free',
      flags: [],
    });
    expect(tagged.pricingTag).toBe('free');
  });

  it('never sends pricingTag: null for untagged README tools', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'sync-readme-'));
    const readmePath = path.join(dir, 'README.md');
    writeFileSync(
      readmePath,
      [
        '# collectiveai.tools',
        '',
        '## Developer Tools',
        '',
        '- [Untagged](https://untagged.example.com/) - No pricing tag here.',
        '- [Tagged](https://tagged.example.com/) - Has a tag. `#paid`',
      ].join('\n')
    );
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(jsonResponse({ created: 2, warnings: [] }));

    await syncReadme(baseEnv(readmePath), fetchImpl);

    const payload = JSON.parse(fetchImpl.mock.calls[0][1].body);
    const byName = Object.fromEntries(payload.items.map(i => [i.name, i]));
    expect(byName.Untagged).not.toHaveProperty('pricingTag');
    expect(byName.Tagged.pricingTag).toBe('paid');
    expect(fetchImpl.mock.calls[0][1].body).not.toContain(
      '"pricingTag":null'
    );
  });
});

describe('syncReadme chunking', () => {
  it('POSTs sequential batches and aggregates counts', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({ created: 400, updated: 0, unchanged: 0, warnings: [] })
      )
      .mockResolvedValueOnce(
        jsonResponse({
          created: 10,
          updated: 5,
          unchanged: 385,
          warnings: ['one warning'],
        })
      )
      .mockResolvedValueOnce(
        jsonResponse({ created: 0, updated: 0, unchanged: 50, warnings: 2 })
      );

    const result = await syncReadme(baseEnv(readmeWithTools(850)), fetchImpl);

    expect(fetchImpl).toHaveBeenCalledTimes(3);
    const payloads = fetchImpl.mock.calls.map(([, init]) =>
      JSON.parse(init.body)
    );
    expect(payloads.map(p => p.items.length)).toEqual([400, 400, 50]);
    expect(payloads.every(p => p.dryRun === false)).toBe(true);
    expect(result).toMatchObject({
      items: 850,
      batches: 3,
      created: 410,
      updated: 5,
      unchanged: 435,
      warnings: 3,
      skipped: false,
    });
  });

  it('respects dryRun on every batch', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(jsonResponse({ created: 0, updated: 0, unchanged: 0 }));
    await syncReadme(
      { ...baseEnv(readmeWithTools(450)), SYNC_DRY_RUN: 'true' },
      fetchImpl
    );
    const payloads = fetchImpl.mock.calls.map(([, init]) =>
      JSON.parse(init.body)
    );
    expect(payloads).toHaveLength(2);
    expect(payloads.every(p => p.dryRun === true)).toBe(true);
  });

  it('fails clearly naming the batch and does not continue', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ created: 400 }))
      .mockResolvedValueOnce(jsonResponse({ error: 'boom' }, 500));

    await expect(
      syncReadme(baseEnv(readmeWithTools(850)), fetchImpl)
    ).rejects.toThrow(/HTTP 500 on batch 2\/3/);
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('never logs the secret, even in error bodies', async () => {
    const fetchImpl = vi
      .fn()
      .mockResolvedValue(
        jsonResponse({ error: 'bad secret test-secret-value' }, 401)
      );
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await expect(
        syncReadme(baseEnv(readmeWithTools(3)), fetchImpl)
      ).rejects.toThrow(/\[redacted\]/);
      const logged = log.mock.calls.flat().join(' ');
      expect(logged).not.toContain('test-secret-value');
    } finally {
      log.mockRestore();
    }
  });
});
