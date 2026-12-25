import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ExternalLink, Loader2, Pencil, Search, Trash2 } from 'lucide-react';
import type { PricingTier } from '../submit/form';

type Kind = 'tool' | 'mcp';

interface Listing {
  _id: string;
  name: string;
  description?: string;
  url?: string;
  website?: string;
  githubUrl?: string;
  pricing?: { _id: string; name: string; slug: string }[];
}

const endpoint = (kind: Kind, id?: string) =>
  kind === 'tool' ? `/api/admin/ai-tools${id ? `/${id}` : ''}` : `/api/admin/mcp-servers${id ? `/${id}` : ''}`;

export default function AdminListings() {
  const [kind, setKind] = useState<Kind>('tool');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState<Listing[]>([]);
  const [tiers, setTiers] = useState<PricingTier[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Listing | null>(null);
  const [reason, setReason] = useState('');
  const [editTarget, setEditTarget] = useState<Listing | null>(null);
  const [form, setForm] = useState({ name: '', description: '', url: '', pricing: '' });

  const load = useCallback(async (k: Kind, q: string) => {
    setLoading(true);
    try {
      const base = k === 'tool' ? '/api/ai-tools' : '/api/mcp';
      const res = await fetch(`${base}?limit=20${q ? `&search=${encodeURIComponent(q)}` : ''}`);
      const data = await res.json().catch(() => ({}));
      setRows(Array.isArray(data.data) ? data.data : []);
    } catch {
      setNotice({ kind: 'error', text: 'Failed to load listings.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(kind, ''); }, [kind, load]);
  useEffect(() => {
    fetch('/api/filters').then(r => r.json())
      .then(data => setTiers(Array.isArray(data.pricing) ? data.pricing : []))
      .catch(() => setTiers([]));
  }, []);

  async function confirmDelete() {
    if (!deleteTarget || !reason.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(endpoint(kind, deleteTarget._id), {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reason: reason.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.message || 'Delete failed');
      setRows(prev => prev.filter(r => r._id !== deleteTarget._id));
      setNotice({ kind: 'success', text: `${deleteTarget.name} deleted.` });
      setDeleteTarget(null);
      setReason('');
    } catch (e) {
      setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Delete failed' });
    } finally {
      setBusy(false);
    }
  }

  function openEdit(row: Listing) {
    setEditTarget(row);
    setForm({
      name: row.name,
      description: row.description || '',
      url: row.website || row.url || row.githubUrl || '',
      pricing: row.pricing?.[0]?._id || '',
    });
  }

  async function saveEdit() {
    if (!editTarget) return;
    setBusy(true);
    try {
      const body: Record<string, unknown> = kind === 'tool'
        ? { name: form.name, description: form.description, url: form.url, website: form.url,
            ...(form.pricing ? { pricing: [form.pricing] } : {}),
            }
        : { name: form.name, description: form.description, githubUrl: form.url };
      const res = await fetch(endpoint(kind, editTarget._id), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || data.message || 'Save failed');
      setRows(prev => prev.map(r => r._id === editTarget._id
        ? { ...r, name: form.name, description: form.description, url: form.url, website: form.url, githubUrl: form.url,
            pricing: form.pricing ? tiers.filter(t => t._id === form.pricing) : r.pricing }
        : r));
      setNotice({ kind: 'success', text: `${form.name} updated.` });
      setEditTarget(null);
    } catch (e) {
      setNotice({ kind: 'error', text: e instanceof Error ? e.message : 'Save failed' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-4 p-4 sm:p-6">
      <div>
        <h1 className="text-2xl font-black text-zinc-950 dark:text-zinc-50">Listings</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Edit or delete live tools and MCP servers. Deletes need a reason and are audit-logged.</p>
      </div>

      {notice && (
        <div role="status" className={notice.kind === 'success'
          ? 'rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-100'
          : 'rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'}>
          {notice.text}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {(['tool', 'mcp'] as Kind[]).map(k => (
          <Button key={k} type="button" variant={kind === k ? 'default' : 'outline'} onClick={() => setKind(k)}>
            {k === 'tool' ? 'Tools' : 'MCP Servers'}
          </Button>
        ))}
        <form className="flex w-full min-w-0 gap-2 sm:w-auto sm:flex-1" onSubmit={e => { e.preventDefault(); void load(kind, query.trim()); }}>
          <Input aria-label="Search listings" placeholder="Search by name…" value={query} onChange={e => setQuery(e.target.value)} />
          <Button type="submit" variant="outline"><Search className="h-4 w-4" /> Search</Button>
        </form>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-zinc-500"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div>
      ) : rows.length === 0 ? (
        <p className="text-sm text-zinc-500">No listings found.</p>
      ) : (
        <div className="space-y-2">
          {rows.map(row => {
            const url = row.website || row.url || row.githubUrl || '';
            return (
              <Card key={row._id}>
                <CardContent className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-zinc-950 dark:text-zinc-50">{row.name}</span>
                      {row.pricing?.[0] && <Badge variant="secondary">{row.pricing[0].name}</Badge>}
                    </div>
                    {url && (
                      <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex max-w-full items-center gap-1 truncate text-sm text-amber-700 hover:underline dark:text-amber-300">
                        <span className="truncate">{url}</span><ExternalLink className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    )}
                  </div>
                  <Button type="button" variant="outline" size="sm" aria-label={`Edit ${row.name}`} onClick={() => openEdit(row)}>
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                  <Button type="button" variant="destructive" size="sm" aria-label={`Delete ${row.name}`}
                    onClick={() => { setDeleteTarget(row); setReason(''); }}>
                    <Trash2 className="h-4 w-4" /> Delete
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={`Delete ${deleteTarget.name}`}>
          <Card className="w-full max-w-md">
            <CardContent className="space-y-3 py-4">
              <h2 className="text-lg font-black">Delete {deleteTarget.name}?</h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">This removes the live listing, its votes, reviews and favorites. It is audit-logged.</p>
              <label className="block text-sm font-semibold" htmlFor="delete-reason">Reason (required)</label>
              <Textarea id="delete-reason" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} placeholder="e.g. Bulk spam wrapper, dead site…" />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
                <Button type="button" variant="destructive" disabled={!reason.trim() || busy} onClick={() => void confirmDelete()}>
                  Delete listing
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true" aria-label={`Edit ${editTarget.name}`}>
          <Card className="w-full max-w-md">
            <CardContent className="space-y-3 py-4">
              <h2 className="text-lg font-black">Edit listing</h2>
              <div>
                <label className="block text-sm font-semibold" htmlFor="edit-name">Name</label>
                <Input id="edit-name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-semibold" htmlFor="edit-description">Description</label>
                <Textarea id="edit-description" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-semibold" htmlFor="edit-url">{kind === 'tool' ? 'URL' : 'GitHub URL'}</label>
                <Input id="edit-url" value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} />
              </div>
              {kind === 'tool' && (
                <div>
                  <label className="block text-sm font-semibold" htmlFor="edit-pricing">Pricing tier</label>
                  <select id="edit-pricing" value={form.pricing} onChange={e => setForm({ ...form, pricing: e.target.value })}
                    className="w-full rounded-md border border-black/15 bg-transparent px-3 py-2 text-sm dark:border-white/15">
                    <option value="">Keep current</option>
                    {tiers.map(t => <option key={t._id} value={t._id}>{t.name}</option>)}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setEditTarget(null)}>Cancel</Button>
                <Button type="button" disabled={busy || !form.name.trim()} onClick={() => void saveEdit()}>Save</Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
