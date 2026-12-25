import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle, XCircle, ExternalLink, Code, Wrench, Loader2, AlertTriangle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CategoryPicker } from '../submit/CategoryPicker';
import type { CategoryOption, PricingTier } from '../submit/form';
import { TOOL_DETAIL_LISTS } from '../submit/ToolDetailsFields';
import type { AITool } from '@/lib/api';

interface PossibleDuplicate {
  name: string;
  url: string;
  type: 'tool' | 'mcp';
  match: 'name' | 'domain';
}

interface Submission {
  _id: string;
  type: 'mcp' | 'tool' | 'client';
  data: Pick<AITool, 'useCases' | 'limitations' | 'examples' | 'alternatives' | 'pricingDetails' | 'pricingUrl' | 'pricingCheckedAt'> & {
    name: string;
    description: string;
    url: string;
    category?: string;
    categories?: string[];
    pricing?: string;
  };
  user: {
    name: string;
    email: string;
  };
  status: string;
  createdAt: string;
  submitterPendingCount?: number;
  submitterTotalCount?: number;
  possibleDuplicates?: PossibleDuplicate[];
}

function hostnameOf(url: string) {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export default function SubmissionList() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [pricingTiers, setPricingTiers] = useState<PricingTier[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<Record<string, string[]>>({});
  const [selectedPricingTier, setSelectedPricingTier] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [bulkProgress, setBulkProgress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [bulkFailures, setBulkFailures] = useState<string[]>([]);
  const [notice, setNotice] = useState<{ kind: 'success' | 'warning'; text: string } | null>(null);
  const [rejectTargets, setRejectTargets] = useState<Submission[]>([]);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [rejectError, setRejectError] = useState<string | null>(null);
  const busy = !!processingId || bulkProgress !== null;
  const selectedSubmissions = submissions.filter(s => selectedIds.has(s._id));
  const allSelected = submissions.length > 0 && selectedSubmissions.length === submissions.length;
  const someSelected = selectedSubmissions.length > 0 && !allSelected;

  useEffect(() => {
    async function fetchSubmissions() {
      try {
        const res = await fetch('/api/admin/submissions');
        if (res.ok) {
          const data = await res.json();
          setSubmissions(data);
          setSelectedCategories(Object.fromEntries(data.map((submission: Submission) => [
            submission._id,
            submission.data.categories?.length ? submission.data.categories : submission.data.category ? [submission.data.category] : [],
          ])));
        }
      } catch (error) {
        console.error('Failed to fetch submissions', error);
      } finally {
        setLoading(false);
      }
    }

    fetchSubmissions();
    fetch('/api/filters')
      .then(async res => {
        if (!res.ok) throw new Error('Failed to load categories. Reload to try again.');
        const data = await res.json();
        setCategories(data.categories || []);
        const tiers = Array.isArray(data.pricing) ? data.pricing : [];
        setPricingTiers(tiers.filter((tier: PricingTier) => tier && typeof tier.name === 'string' && typeof tier.slug === 'string'));
      })
      .catch(() => setCategoryError('Failed to load categories. Reload to try again.'));
  }, []);

  // The tier sent on approve: the reviewer's choice if they touched the
  // dropdown, otherwise the submitted pricing matched against the live
  // tier list by name or slug. If the filters fetch fails there are no
  // tiers to match and no tier is sent.
  function pricingTierFor(submission: Submission): string {
    if (submission._id in selectedPricingTier) return selectedPricingTier[submission._id];
    const submitted = typeof submission.data.pricing === 'string' ? submission.data.pricing.trim().toLowerCase() : '';
    if (!submitted) return '';
    return pricingTiers.find(tier => tier.name.toLowerCase() === submitted || tier.slug.toLowerCase() === submitted)?.slug || '';
  }


  function toggleSelected(id: string, checked: boolean) {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (checked) next.add(id); else next.delete(id);
      return next;
    });
  }

  function removeSubmissions(ids: Set<string>) {
    setSubmissions(prev => prev.filter(s => !ids.has(s._id)));
    setSelectedIds(prev => new Set([...prev].filter(id => !ids.has(id))));
  }

  async function approveOne(submission: Submission): Promise<string | null> {
    const pricingTier = pricingTierFor(submission);
    try {
      const res = await fetch(`/api/admin/submissions/${submission._id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          categories: selectedCategories[submission._id] || [],
          ...(pricingTier ? { pricingTier } : {}),
        }),
      });
      if (res.ok) return null;
      const data = await res.json().catch(() => ({}));
      return data.error || data.details || `Failed to approve submission (${res.status})`;
    } catch (err) {
      return `Network error: ${err instanceof Error ? err.message : 'Unknown error'}`;
    }
  }

  async function handleApprove(submission: Submission) {
    setProcessingId(submission._id);
    setError(null);
    setNotice(null);
    setBulkFailures([]);
    const failure = await approveOne(submission);
    if (failure) {
      setError(failure);
    } else {
      removeSubmissions(new Set([submission._id]));
    }
    setProcessingId(null);
  }

  async function handleBulkApprove() {
    const eligible = selectedSubmissions.filter(s => s.type !== 'tool' || selectedCategories[s._id]?.length);
    const skipped = selectedSubmissions.length - eligible.length;
    setError(null);
    setNotice(null);
    setBulkFailures([]);
    if (!eligible.length) {
      setNotice({
        kind: 'warning',
        text: `Skipped ${skipped} selected submission${skipped === 1 ? '' : 's'} with no category selected. Select at least one category for each tool before approving.`,
      });
      return;
    }
    const succeeded = new Set<string>();
    const failures: string[] = [];
    for (const [index, submission] of eligible.entries()) {
      setBulkProgress(`Approving ${index + 1}/${eligible.length}`);
      const failure = await approveOne(submission);
      if (failure) failures.push(`"${submission.data.name}": ${failure}`);
      else succeeded.add(submission._id);
    }
    setBulkProgress(null);
    removeSubmissions(succeeded);
    setBulkFailures(failures);
    const parts = [`Approved ${succeeded.size} submission${succeeded.size === 1 ? '' : 's'}.`];
    if (skipped) parts.push(`Skipped ${skipped} selected submission${skipped === 1 ? '' : 's'} with no category selected.`);
    if (failures.length) parts.push(`${failures.length} failed — see below.`);
    setNotice({ kind: skipped || failures.length ? 'warning' : 'success', text: parts.join(' ') });
  }

  function openRejectEditor(targets: Submission[]) {
    const bulk = targets.length > 1;
    const name = bulk ? '{name}' : targets[0].data.name;
    const submitter = bulk ? 'there' : targets[0].user?.name || 'there';
    setRejectTargets(targets);
    setEmailSubject(`Your submission "${name}" was not approved`);
    setEmailBody([
      `Hi ${submitter},`,
      '',
      `Thanks for submitting "${name}" to Collective AI Tools. After review, we won't be adding it to the directory at this time.`,
      '',
      'This can happen when a listing does not fit the directory, duplicates an existing entry, or its pricing or details could not be verified. You are welcome to resubmit with more detail if things change.',
      '',
      'Thanks again for contributing,',
      'The Collective AI Tools team',
    ].join('\n'));
    setSendEmail(true);
    setRejectError(null);
  }

  useEffect(() => {
    if (!rejectTargets.length) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !busy) setRejectTargets([]);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [rejectTargets, busy]);

  function closeRejectEditor() {
    if (busy) return;
    setRejectTargets([]);
    setRejectError(null);
  }

  async function handleReject() {
    if (!rejectTargets.length) return;
    const targets = rejectTargets;
    const bulk = targets.length > 1;
    setRejectError(null);
    setError(null);
    setNotice(null);
    setBulkFailures([]);
    if (!bulk) setProcessingId(targets[0]._id);

    const succeeded = new Set<string>();
    const failures: string[] = [];
    let emailsSent = 0;
    let lastEmailError: string | undefined;
    for (const [index, target] of targets.entries()) {
      if (bulk) setBulkProgress(`Rejecting ${index + 1}/${targets.length}`);
      try {
        const res = await fetch(`/api/admin/submissions/${target._id}/reject`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            emailSubject: emailSubject.replace(/\{name\}/g, target.data.name),
            emailBody: emailBody.replace(/\{name\}/g, target.data.name),
            sendEmail,
          }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          failures.push(`"${target.data.name}": ${data.error || data.details || `Failed to reject submission (${res.status})`}`);
          continue;
        }
        const data = await res.json().catch(() => ({}));
        succeeded.add(target._id);
        if (data.emailSent === true) emailsSent += 1;
        if (data.emailError) lastEmailError = data.emailError;
      } catch (err) {
        failures.push(`"${target.data.name}": Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
      }
    }

    setProcessingId(null);
    setBulkProgress(null);
    removeSubmissions(succeeded);

    if (!bulk) {
      const target = targets[0];
      if (failures.length) {
        setRejectError(failures[0].replace(`"${target.data.name}": `, ''));
        return;
      }
      setRejectTargets([]);
      if (!sendEmail) {
        setNotice({ kind: 'success', text: `Rejected "${target.data.name}" without sending an email.` });
      } else if (emailsSent === 1) {
        setNotice({ kind: 'success', text: `Rejected "${target.data.name}" and sent the rejection email to ${target.user?.email}.` });
      } else {
        setNotice({
          kind: 'warning',
          text: `Rejected "${target.data.name}", but the email was NOT sent. SMTP may not be configured on the backend.${lastEmailError ? ` (${lastEmailError})` : ''}`,
        });
      }
      return;
    }

    if (failures.length) {
      // Keep the editor open on just the failures so they can be retried.
      setRejectTargets(targets.filter(t => !succeeded.has(t._id)));
      setRejectError(`${failures.length} rejection${failures.length === 1 ? '' : 's'} failed: ${failures.join('; ')}`);
      if (succeeded.size) {
        setNotice({ kind: 'warning', text: `Rejected ${succeeded.size} of ${targets.length} submissions.` });
      }
      return;
    }
    setRejectTargets([]);
    if (!sendEmail) {
      setNotice({ kind: 'success', text: `Rejected ${succeeded.size} submissions without sending emails.` });
    } else if (emailsSent === succeeded.size) {
      setNotice({ kind: 'success', text: `Rejected ${succeeded.size} submissions and sent ${emailsSent} rejection emails.` });
    } else {
      setNotice({
        kind: 'warning',
        text: `Rejected ${succeeded.size} submissions, but only ${emailsSent} of ${succeeded.size} rejection emails were sent. SMTP may not be configured on the backend.${lastEmailError ? ` (${lastEmailError})` : ''}`,
      });
    }
  }

  if (loading) return <div>Loading submissions...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Pending Submissions</h1>

      {categoryError && <p role="alert" className="text-red-600">{categoryError}</p>}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}
      {notice && (
        <div
          role={notice.kind === 'warning' ? 'alert' : 'status'}
          className={notice.kind === 'warning'
            ? 'bg-amber-50 border border-amber-300 text-amber-900 px-4 py-3 rounded-lg dark:bg-amber-400/10 dark:border-amber-400/40 dark:text-amber-200'
            : 'bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg dark:bg-emerald-500/10 dark:border-emerald-400/30 dark:text-emerald-200'}
        >
          {notice.text}
        </div>
      )}
      {bulkFailures.length > 0 && (
        <div role="alert" className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
          <p className="font-semibold">Some submissions could not be processed:</p>
          <ul className="mt-1 list-disc pl-5">
            {bulkFailures.map((failure, index) => <li key={index}>{failure}</li>)}
          </ul>
        </div>
      )}

      {submissions.length === 0 ? (
        <Card>
            <CardContent className="p-12 text-center text-sm font-medium text-zinc-500 dark:text-zinc-400">
                No pending submissions found. Good job!
            </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="select-all-submissions" className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                <input
                  id="select-all-submissions"
                  type="checkbox"
                  checked={allSelected}
                  ref={el => { if (el) el.indeterminate = someSelected; }}
                  onChange={e => setSelectedIds(e.target.checked ? new Set(submissions.map(s => s._id)) : new Set())}
                  disabled={busy}
                  className="h-4 w-4 shrink-0 accent-amber-500"
                />
                Select all
              </label>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                {submissions.length} pending
              </span>
            </div>

            {selectedSubmissions.length > 0 && (
              <div className="sticky top-2 z-10 flex flex-wrap items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 shadow-[2px_2px_0_rgb(255_176_32/0.45)] dark:border-amber-400/40 dark:bg-[#1a1608]">
                <span className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  {selectedSubmissions.length} selected
                </span>
                {bulkProgress && (
                  <span role="status" className="flex items-center gap-1.5 text-sm font-medium text-amber-800 dark:text-amber-200">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {bulkProgress}
                  </span>
                )}
                <div className="ml-auto flex flex-wrap items-center gap-2">
                  <Button size="sm" variant="outline" onClick={() => setSelectedIds(new Set())} disabled={busy}>
                    Clear
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                    onClick={() => openRejectEditor(selectedSubmissions)}
                    disabled={busy}
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Bulk reject
                  </Button>
                  <Button
                    size="sm"
                    className="bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] hover:bg-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300"
                    onClick={() => void handleBulkApprove()}
                    disabled={busy}
                  >
                    <CheckCircle className="h-4 w-4 mr-1" />
                    Bulk approve
                  </Button>
                </div>
              </div>
            )}

            {submissions.map((submission) => (
                <Card key={submission._id}>
                    <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row gap-6 justify-between items-start">
                             <div className="flex-1 space-y-2">
                                <div className="flex flex-wrap items-center gap-3">
                                    <input
                                      type="checkbox"
                                      aria-label={`Select ${submission.data.name}`}
                                      checked={selectedIds.has(submission._id)}
                                      onChange={e => toggleSelected(submission._id, e.target.checked)}
                                      disabled={busy}
                                      className="h-4 w-4 shrink-0 accent-amber-500"
                                    />
                                    <Badge variant={submission.type === 'mcp' ? 'default' : 'secondary'} className="flex items-center gap-1">
                                        {submission.type === 'mcp' ? <Code className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                                        {submission.type === 'mcp' ? 'MCP Server' : submission.type === 'client' ? 'MCP Client' : 'AI Tool'}
                                    </Badge>
                                    {(submission.submitterPendingCount ?? 0) > 1 && (
                                      <span
                                        title={submission.submitterTotalCount ? `${submission.submitterTotalCount} total submissions from this submitter` : undefined}
                                        className={(submission.submitterPendingCount ?? 0) >= 5
                                          ? 'rounded-full border border-red-300 bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700 dark:border-red-400/50 dark:bg-red-500/15 dark:text-red-300'
                                          : 'rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800 dark:border-amber-400/50 dark:bg-amber-400/10 dark:text-amber-200'}
                                      >
                                        {submission.submitterPendingCount} pending from this submitter
                                      </span>
                                    )}
                                    <span className="text-sm text-zinc-500">
                                        by {submission.user?.name} ({submission.user?.email})
                                    </span>
                                    <span className="text-sm text-zinc-400">
                                        {new Date(submission.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold">{submission.data.name}</h3>
                                <p className="text-zinc-600 dark:text-zinc-300">{submission.data.description}</p>
                                {!!submission.possibleDuplicates?.length && (
                                  <div className="space-y-1 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-400/40 dark:bg-amber-400/10 dark:text-amber-200">
                                    {submission.possibleDuplicates.slice(0, 3).map((duplicate, index) => (
                                      <p key={index} className="flex flex-wrap items-center gap-1.5">
                                        <AlertTriangle className="h-4 w-4 shrink-0" />
                                        <span>Possible duplicate:</span>
                                        <a
                                          href={duplicate.url}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="font-semibold underline hover:no-underline"
                                        >
                                          {duplicate.name} ({hostnameOf(duplicate.url)})
                                        </a>
                                      </p>
                                    ))}
                                    {submission.possibleDuplicates.length > 3 && (
                                      <p className="pl-6 text-xs">+{submission.possibleDuplicates.length - 3} more possible duplicates</p>
                                    )}
                                  </div>
                                )}
                                {submission.type === 'tool' && <details className="rounded-lg border border-black/10 bg-[#fbf8ef]/60 p-3 dark:border-white/10 dark:bg-[#100e0a]/60">
                                  <summary className="cursor-pointer text-sm font-medium">Review tool details</summary>
                                  <div className="mt-3 space-y-3 text-sm">
                                    {TOOL_DETAIL_LISTS.map(({ key, label }) => submission.data[key]?.length ? <div key={key}><h4 className="font-semibold">{label}</h4><ul className="list-disc pl-5">{submission.data[key]?.map((value, index) => <li key={index} className="whitespace-pre-wrap break-words">{value}</li>)}</ul></div> : null)}
                                    <p className="whitespace-pre-wrap">{submission.data.pricingDetails || 'No pricing notes supplied.'}</p>
                                    {submission.data.pricingUrl && <a href={submission.data.pricingUrl} target="_blank" rel="noopener noreferrer" className="block text-amber-700 dark:text-amber-300 underline">Pricing source</a>}
                                    {submission.data.pricingCheckedAt && <p>Contributor checked pricing: {submission.data.pricingCheckedAt}</p>}
                                  </div>
                                </details>}
                                <div className="flex items-center gap-4 text-sm mt-2">
                                     <a href={submission.data.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 font-semibold text-amber-700 hover:underline dark:text-amber-300 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 rounded-sm">
                                        <ExternalLink className="h-4 w-4" />
                                        View Resource
                                     </a>

                                </div>
                                <fieldset disabled={busy}>
                                  <CategoryPicker
                                    available={categories}
                                    selectedIds={selectedCategories[submission._id] || []}
                                    onChange={ids => setSelectedCategories(prev => ({ ...prev, [submission._id]: ids }))}
                                  />
                                </fieldset>
                                {submission.type === 'tool' && (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <label htmlFor={`pricing-tier-${submission._id}`} className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                                      Pricing tier
                                    </label>
                                    <select
                                      id={`pricing-tier-${submission._id}`}
                                      aria-label={`Pricing tier for ${submission.data.name}`}
                                      value={pricingTierFor(submission)}
                                      onChange={e => setSelectedPricingTier(prev => ({ ...prev, [submission._id]: e.target.value }))}
                                      disabled={busy || !pricingTiers.length}
                                      className="rounded-lg border border-black/15 bg-white px-3 py-1.5 text-sm text-zinc-950 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-60 dark:border-white/20 dark:bg-[#14120e] dark:text-zinc-50"
                                    >
                                      <option value="">
                                        {submission.data.pricing ? `Keep submitted pricing (${submission.data.pricing})` : 'Pricing tier (optional)'}
                                      </option>
                                      {pricingTiers.map(tier => (
                                        <option key={tier.slug} value={tier.slug}>{tier.name}</option>
                                      ))}
                                    </select>
                                  </div>
                                )}
                                {submission.type === 'tool' && !selectedCategories[submission._id]?.length && (
                                  <p className="text-sm text-amber-700">Select at least one category before approving.</p>
                                )}
                             </div>

                             <div className="flex items-center gap-3">
                                <Button
                                    size="sm"
                                    variant="outline"
                                    className="text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                                    onClick={() => openRejectEditor([submission])}
                                    disabled={busy}
                                >
                                    {processingId === submission._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4 mr-1" />}
                                    Reject
                                </Button>
                                <Button
                                    size="sm"
                                    className="bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] hover:bg-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300"
                                    onClick={() => void handleApprove(submission)}
                                    disabled={busy || (submission.type === 'tool' && !selectedCategories[submission._id]?.length)}
                                >
                                    {processingId === submission._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-1" />}
                                    Approve
                                </Button>
                             </div>
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
      )}

      {rejectTargets.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
          <button
            type="button"
            aria-label="Cancel rejection"
            onClick={closeRejectEditor}
            className="absolute inset-0 bg-black/55"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reject-dialog-title"
            className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border border-black/10 bg-[#fffdf7] p-5 shadow-[4px_4px_0_rgb(255_176_32/0.45)] dark:border-white/10 dark:bg-[#14120e] sm:rounded-2xl sm:p-6"
          >
            <h2 id="reject-dialog-title" className="text-lg font-black text-zinc-950 dark:text-zinc-50">
              {rejectTargets.length > 1
                ? `Reject ${rejectTargets.length} submissions`
                : <>Reject &ldquo;{rejectTargets[0].data.name}&rdquo;</>}
            </h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              {rejectTargets.length > 1
                ? <>One email template for all {rejectTargets.length} selected submissions. Use <code className="font-semibold">{'{name}'}</code> in the subject or body — it is replaced with each submission&rsquo;s name before sending.</>
                : <>Submitted by {rejectTargets[0].user?.name} ({rejectTargets[0].user?.email}). Edit the email below, or reject without sending one.</>}
            </p>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reject-email-subject" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Email subject</label>
                <Input
                  id="reject-email-subject"
                  value={emailSubject}
                  onChange={e => setEmailSubject(e.target.value)}
                  disabled={busy}
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="reject-email-body" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Email body</label>
                <Textarea
                  id="reject-email-body"
                  value={emailBody}
                  onChange={e => setEmailBody(e.target.value)}
                  disabled={busy}
                  rows={10}
                />
              </div>
              <label htmlFor="reject-send-email" className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                <input
                  id="reject-send-email"
                  type="checkbox"
                  checked={sendEmail}
                  onChange={e => setSendEmail(e.target.checked)}
                  disabled={busy}
                  className="h-4 w-4 shrink-0 accent-amber-500"
                />
                Send email to submitter{rejectTargets.length > 1 ? 's' : ''}
              </label>
              {bulkProgress && (
                <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-amber-800 dark:text-amber-200">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {bulkProgress}
                </p>
              )}
              {rejectError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                  {rejectError}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-3 pt-1">
                <Button variant="outline" onClick={closeRejectEditor} disabled={busy}>
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleReject()}
                  disabled={busy}
                  className="bg-red-600 text-white shadow-[2px_2px_0_rgb(23_19_10/0.35)] hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400"
                >
                  {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {sendEmail
                    ? rejectTargets.length > 1 ? `Reject ${rejectTargets.length} & send mail` : 'Reject & send mail'
                    : rejectTargets.length > 1 ? `Reject ${rejectTargets.length} without email` : 'Reject without email'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
