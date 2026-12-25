import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { CheckCircle, XCircle, ExternalLink, Code, Wrench, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CategoryPicker } from '../submit/CategoryPicker';
import type { CategoryOption } from '../submit/form';
import { TOOL_DETAIL_LISTS } from '../submit/ToolDetailsFields';
import type { AITool } from '@/lib/api';

interface Submission {
  _id: string;
  type: 'mcp' | 'tool' | 'client';
  data: Pick<AITool, 'useCases' | 'limitations' | 'examples' | 'alternatives' | 'pricingDetails' | 'pricingUrl' | 'pricingCheckedAt'> & {
    name: string;
    description: string;
    url: string;
    category?: string;
    categories?: string[];
  };
  user: {
    name: string;
    email: string;
  };
  status: string;
  createdAt: string;
}

export default function SubmissionList() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<Record<string, string[]>>({});
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'success' | 'warning'; text: string } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Submission | null>(null);
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');
  const [sendEmail, setSendEmail] = useState(true);
  const [rejectError, setRejectError] = useState<string | null>(null);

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
      })
      .catch(() => setCategoryError('Failed to load categories. Reload to try again.'));
  }, []);

  async function handleApprove(id: string) {
    setProcessingId(id);
    setError(null);
    setNotice(null);
    try {
        const res = await fetch(`/api/admin/submissions/${id}/approve`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ categories: selectedCategories[id] || [] }),
        });
        if (res.ok) {
            setSubmissions(prev => prev.filter(s => s._id !== id));
        } else {
            const data = await res.json().catch(() => ({}));
            setError(data.error || data.details || `Failed to approve submission (${res.status})`);
        }
    } catch (err) {
        setError(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
        setProcessingId(null);
    }
  }

  function openRejectEditor(submission: Submission) {
    const submitter = submission.user?.name || 'there';
    setRejectTarget(submission);
    setEmailSubject(`Your submission "${submission.data.name}" was not approved`);
    setEmailBody([
      `Hi ${submitter},`,
      '',
      `Thanks for submitting "${submission.data.name}" to Collective AI Tools. After review, we won't be adding it to the directory at this time.`,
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
    if (!rejectTarget) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !processingId) setRejectTarget(null);
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [rejectTarget, processingId]);

  function closeRejectEditor() {
    if (processingId) return;
    setRejectTarget(null);
    setRejectError(null);
  }

  async function handleReject() {
    if (!rejectTarget) return;
    const target = rejectTarget;
    setProcessingId(target._id);
    setRejectError(null);
    setError(null);
    setNotice(null);
    try {
        const res = await fetch(`/api/admin/submissions/${target._id}/reject`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ emailSubject, emailBody, sendEmail }),
        });
        if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            setRejectError(data.error || data.details || `Failed to reject submission (${res.status})`);
            return;
        }
        const data = await res.json().catch(() => ({}));
        setSubmissions(prev => prev.filter(s => s._id !== target._id));
        setRejectTarget(null);
        if (!sendEmail) {
            setNotice({ kind: 'success', text: `Rejected "${target.data.name}" without sending an email.` });
        } else if (data.emailSent === true) {
            setNotice({ kind: 'success', text: `Rejected "${target.data.name}" and sent the rejection email to ${target.user?.email}.` });
        } else {
            setNotice({
                kind: 'warning',
                text: `Rejected "${target.data.name}", but the email was NOT sent. SMTP may not be configured on the backend.${data.emailError ? ` (${data.emailError})` : ''}`,
            });
        }
    } catch (err) {
        setRejectError(`Network error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
        setProcessingId(null);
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

      {submissions.length === 0 ? (
        <Card>
            <CardContent className="p-12 text-center text-sm font-medium text-zinc-500 dark:text-zinc-400">
                No pending submissions found. Good job!
            </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
            {submissions.map((submission) => (
                <Card key={submission._id}>
                    <CardContent className="p-6">
                        <div className="flex flex-col lg:flex-row gap-6 justify-between items-start">
                             <div className="flex-1 space-y-2">
                                <div className="flex items-center gap-3">
                                    <Badge variant={submission.type === 'mcp' ? 'default' : 'secondary'} className="flex items-center gap-1">
                                        {submission.type === 'mcp' ? <Code className="h-3 w-3" /> : <Wrench className="h-3 w-3" />}
                                        {submission.type === 'mcp' ? 'MCP Server' : submission.type === 'client' ? 'MCP Client' : 'AI Tool'}
                                    </Badge>
                                    <span className="text-sm text-zinc-500">
                                        by {submission.user?.name} ({submission.user?.email})
                                    </span>
                                    <span className="text-sm text-zinc-400">
                                        {new Date(submission.createdAt).toLocaleDateString()}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold">{submission.data.name}</h3>
                                <p className="text-zinc-600 dark:text-zinc-300">{submission.data.description}</p>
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
                                <fieldset disabled={!!processingId}>
                                  <CategoryPicker
                                    available={categories}
                                    selectedIds={selectedCategories[submission._id] || []}
                                    onChange={ids => setSelectedCategories(prev => ({ ...prev, [submission._id]: ids }))}
                                  />
                                </fieldset>
                                {submission.type === 'tool' && !selectedCategories[submission._id]?.length && (
                                  <p className="text-sm text-amber-700">Select at least one category before approving.</p>
                                )}
                             </div>

                             <div className="flex items-center gap-3">
                                <Button 
                                    size="sm" 
                                    variant="outline"
                                    className="text-red-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200"
                                    onClick={() => openRejectEditor(submission)}
                                    disabled={!!processingId}
                                >
                                    {processingId === submission._id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4 mr-1" />}
                                    Reject
                                </Button>
                                <Button 
                                    size="sm"
                                    className="bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] hover:bg-zinc-900 dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)] dark:hover:bg-amber-300"
                                    onClick={() => handleApprove(submission._id)}
                                    disabled={!!processingId || (submission.type === 'tool' && !selectedCategories[submission._id]?.length)}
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

      {rejectTarget && (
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
              Reject &ldquo;{rejectTarget.data.name}&rdquo;
            </h2>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Submitted by {rejectTarget.user?.name} ({rejectTarget.user?.email}). Edit the email below, or reject without sending one.
            </p>
            <div className="mt-4 space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="reject-email-subject" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Email subject</label>
                <Input
                  id="reject-email-subject"
                  value={emailSubject}
                  onChange={e => setEmailSubject(e.target.value)}
                  disabled={!!processingId}
                  autoFocus
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="reject-email-body" className="block text-sm font-semibold text-zinc-950 dark:text-zinc-50">Email body</label>
                <Textarea
                  id="reject-email-body"
                  value={emailBody}
                  onChange={e => setEmailBody(e.target.value)}
                  disabled={!!processingId}
                  rows={10}
                />
              </div>
              <label htmlFor="reject-send-email" className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                <input
                  id="reject-send-email"
                  type="checkbox"
                  checked={sendEmail}
                  onChange={e => setSendEmail(e.target.checked)}
                  disabled={!!processingId}
                  className="h-4 w-4 shrink-0 accent-amber-500"
                />
                Send email to submitter
              </label>
              {rejectError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-400/30 dark:bg-red-500/10 dark:text-red-300">
                  {rejectError}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-3 pt-1">
                <Button variant="outline" onClick={closeRejectEditor} disabled={!!processingId}>
                  Cancel
                </Button>
                <Button
                  onClick={() => void handleReject()}
                  disabled={!!processingId}
                  className="bg-red-600 text-white shadow-[2px_2px_0_rgb(23_19_10/0.35)] hover:bg-red-700 dark:bg-red-500 dark:hover:bg-red-400"
                >
                  {processingId === rejectTarget._id ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                  {sendEmail ? 'Reject & send mail' : 'Reject without email'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
