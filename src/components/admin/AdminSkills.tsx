import { useEffect, useState } from 'react';
import { Card } from '@/components/ui/card';
import { CheckCircle, XCircle, ExternalLink, Loader2, Puzzle, Tag, Star } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface SkillSubmission {
  _id: string;
  name: string;
  description: string;
  author: string;
  repo: string;
  stars: number;
  installCommand: string;
  compatibleAgents: string[];
  category: string;
  tags: string[];
  submittedBy: {
    name: string;
    email: string;
  } | null;
  status: string;
  createdAt: string;
}

const categoryColors: Record<string, string> = {
  coding: 'border-amber-300 bg-amber-100 text-amber-800 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200',
  security: 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300',
  design: 'border-black/15 bg-zinc-100 text-zinc-700 dark:border-white/15 dark:bg-white/10 dark:text-zinc-200',
  automation: 'border-zinc-950 bg-zinc-950 text-amber-300 dark:border-amber-400 dark:bg-amber-400 dark:text-zinc-950',
  productivity: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200',
  infrastructure: 'border-black/10 bg-white text-zinc-700 dark:border-white/10 dark:bg-[#1a1711] dark:text-zinc-200',
  performance: 'border-amber-400 bg-amber-400/20 text-amber-900 dark:border-amber-400/50 dark:bg-amber-400/20 dark:text-amber-100',
};

export default function AdminSkills() {
  const [submissions, setSubmissions] = useState<SkillSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchSubmissions();
  }, []);

  async function fetchSubmissions() {
    try {
      const res = await fetch('/api/admin/skills');
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data);
      }
    } catch {
      setError(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    setProcessingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/skills/${id}/approve`, { method: 'POST' });
      if (res.ok) {
        setSubmissions((prev) => prev.filter((s) => s._id !== id));
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Failed to approve (${res.status})`);
      }
    } catch {
      setError('Network error');
    } finally {
      setProcessingId(null);
    }
  }

  async function handleReject(id: string) {
    setProcessingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/skills/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSubmissions((prev) => prev.filter((s) => s._id !== id));
      } else {
        const data = await res.json().catch(() => ({}));
        setError(data.error || `Failed to reject (${res.status})`);
      }
    } catch {
      setError('Network error');
    } finally {
      setProcessingId(null);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-amber-600 dark:text-amber-300" />
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <Puzzle className="h-6 w-6 text-amber-700 dark:text-amber-300" />
        <div>
          <h1 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Skill Submissions</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Review and approve agent skills submitted by the community
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-lg text-sm text-red-600 dark:text-red-400">
          {error}
        </div>
      )}

      {submissions.length === 0 ? (
        <Card className="p-12 text-center">
          <Puzzle className="mx-auto mb-4 h-12 w-12 text-amber-500/70 dark:text-amber-300/70" />
          <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50 mb-2">No pending submissions</h3>
          <p className="text-zinc-500 dark:text-zinc-400">All caught up! New skill submissions will appear here.</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {submissions.map((s) => (
            <Card key={s._id} className="p-6">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                      {s.name}
                    </h3>
                    <Badge variant="outline" className={`text-xs ${categoryColors[s.category] || ''}`}>
                      {s.category}
                    </Badge>
                  </div>
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    by {s.author}
                    {s.submittedBy && (
                      <span className="ml-2 text-xs">
                        (submitted by {s.submittedBy.name})
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-zinc-400">
                  <Star className="h-4 w-4 text-amber-500" />
                  <span>{s.stars.toLocaleString()}</span>
                </div>
              </div>

              <p className="text-sm text-zinc-600 dark:text-zinc-400 mb-3 line-clamp-2">
                {s.description}
              </p>

              <div className="flex flex-wrap gap-1.5 mb-3">
                {s.tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-white/10 text-zinc-600 dark:text-zinc-400 text-[10px] font-medium"
                  >
                    <Tag className="h-2.5 w-2.5 mr-1" />
                    {tag}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap gap-1 mb-3">
                {s.compatibleAgents.map((agent) => (
                  <span
                    key={agent}
                    className="inline-flex items-center rounded-full border border-amber-300/70 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800 dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-200"
                  >
                    {agent}
                  </span>
                ))}
              </div>

              <code className="mb-4 block truncate rounded-lg border border-black/8 bg-[#fbf8ef] p-2 font-mono text-xs text-zinc-700 dark:border-white/8 dark:bg-[#100e0a] dark:text-zinc-300">
                {s.installCommand}
              </code>

              <div className="flex items-center justify-between">
                <a
                  href={s.repo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-amber-700 dark:text-amber-300 hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  {s.repo.replace('https://github.com/', '')}
                </a>

                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleReject(s._id)}
                    disabled={processingId === s._id}
                    className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-500/10"
                  >
                    <XCircle className="h-4 w-4 mr-1" />
                    Reject
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleApprove(s._id)}
                    disabled={processingId === s._id}
                  >
                    {processingId === s._id ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-1" />
                    )}
                    Approve
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
