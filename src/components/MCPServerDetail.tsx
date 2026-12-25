/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React, { useEffect, useState } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { useParams, useNavigate } from 'react-router-dom';
import { withUtm } from '@/lib/outbound';
import { recordResourceClick, recordResourceView } from '@/lib/engagement';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { ListingLogo } from './listing/ListingLogo';
import { BadgeEmbed } from './badge/BadgeEmbed';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Star,
  Globe,
  CheckCircle,
  AlertCircle,
  Calendar,
  Clock,
  FileText,
  Zap,
  Settings,
  GitBranch,
  Copy,
  MessageSquare,
  Plus
} from 'lucide-react';

const cardClass =
  'border-black/10 bg-white text-zinc-950 shadow-none dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-50';
const cardTitleClass =
  'flex items-center gap-2 text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50';
const titleIconClass = 'h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400';
const chipClass =
  'inline-flex items-center gap-1 rounded-[3px] border border-black/10 bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-zinc-600 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300';
const outlineButton =
  'border-black/15 bg-white hover:border-amber-500 hover:bg-amber-50 dark:border-white/15 dark:bg-[#14120e] dark:hover:bg-amber-400/10';
const primaryButton =
  'font-bold shadow-[3px_3px_0_rgb(23_19_10/0.9)] dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]';
const metaLabel =
  'font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
import SEO from './SEO';
import { mcpStructuredData } from '../../ssr/structured-data.mjs';
import { fetchMCPServers, MCPServer } from '@/lib/api';
import ReviewSection from './ReviewSection';
import ReactMarkdown, { Components } from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

const buildReadmeComponents = (resolveUrl: (url: string | undefined) => string): Components => ({
  h1: (props) => <h1 className="mb-4 mt-6 break-words text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50" {...props} />,
  h2: (props) => <h2 className="mb-3 mt-5 break-words text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50" {...props} />,
  h3: (props) => <h3 className="mb-2 mt-4 break-words text-lg font-bold text-zinc-950 dark:text-zinc-50" {...props} />,
  p: (props) => <p className="mb-4 leading-relaxed" {...props} />,
  ul: (props) => <ul className="mb-4 list-disc pl-5 marker:text-amber-500" {...props} />,
  ol: (props) => <ol className="mb-4 list-decimal pl-5 marker:font-mono marker:text-amber-600 dark:marker:text-amber-400" {...props} />,
  li: (props) => <li className="mb-1" {...props} />,
  a: (props) => <a className="break-words font-semibold text-amber-700 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200" {...props} />,
  code: (props) => <code className="rounded-[3px] bg-amber-500/10 px-1 py-0.5 font-mono text-sm text-zinc-900 dark:bg-amber-400/10 dark:text-zinc-100" {...props} />,
  pre: (props) => <pre className="mb-4 overflow-x-auto rounded-lg border border-black/10 bg-zinc-950 p-4 font-mono text-sm text-zinc-50 dark:border-white/10 dark:bg-black/50 [&_code]:bg-transparent [&_code]:p-0 [&_code]:text-inherit" {...props} />,
  blockquote: (props) => <blockquote className="my-4 border-l-4 border-amber-400 pl-4 italic text-zinc-600 dark:text-zinc-400" {...props} />,
  table: (props) => (
    <div className="mb-4 overflow-x-auto rounded-lg border border-black/10 dark:border-white/10">
      <table className="w-full border-collapse text-sm" {...props} />
    </div>
  ),
  th: (props) => <th className="border-b border-black/10 bg-amber-50 px-3 py-2 text-left font-bold dark:border-white/10 dark:bg-white/5" {...props} />,
  td: (props) => <td className="border-b border-black/5 px-3 py-2 align-top dark:border-white/5" {...props} />,
  hr: (props) => <hr className="my-6 border-black/10 dark:border-white/10" {...props} />,
  img: ({ src, ...props }) => {
    const resolvedSrc = resolveUrl(src);
    const lowerSrc = resolvedSrc?.toLowerCase() || '';
    const isBadge = [
      'shields.io', 'badgen.net', 'badge.svg', '/badge/', 'trendshift.io',
      'goreportcard.com', 'coveralls.io', 'codecov.io',
      'github.com/actions', 'workflow/status', 'travis-ci.org',
      'circleci.com', 'api.visitorbadge.io', 'hitcounter'
    ].some(pattern => lowerSrc.includes(pattern));
    if (isBadge) return null;
    return <img src={resolvedSrc} className="my-4 h-auto max-w-full rounded-lg border border-black/10 dark:border-white/10" {...props} />;
  },
  source: ({ srcSet, ...props }) => (
    <source srcSet={resolveUrl(srcSet)} {...props} />
  ),
  div: (props) => <div {...props} />,
});

const MCPServerSidebar: React.FC<{
  server: MCPServer;
  languageName: string | undefined;
}> = ({ server, languageName }) => (
  <div className="space-y-6">
    <Card className={cardClass}>
      <CardHeader>
        <CardTitle className={cardTitleClass}>Quick Info</CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2.5 last:border-b-0 dark:border-white/5">
          <span className={metaLabel}>Author</span>
          <span className="min-w-0 break-words text-right font-semibold text-zinc-950 dark:text-zinc-50">{server.author}</span>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2.5 last:border-b-0 dark:border-white/5">
          <span className={metaLabel}>Language</span>
          {languageName && <span className={chipClass}>{languageName}</span>}
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2.5 last:border-b-0 dark:border-white/5">
          <span className={metaLabel}>Type</span>
          <span className={chipClass}>{server.type}</span>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2.5 last:border-b-0 dark:border-white/5">
          <span className={metaLabel}>Location</span>
          <div className="flex items-center gap-1 font-semibold text-zinc-950 dark:text-zinc-50">
            <Globe aria-hidden="true" className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>{server.location}</span>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2.5 last:border-b-0 dark:border-white/5">
          <span className={metaLabel}>License</span>
          <span className="min-w-0 break-words text-right font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">{server.license}</span>
        </div>
        <div className="flex items-center justify-between gap-3 border-b border-black/5 py-2.5 last:border-b-0 dark:border-white/5">
          <span className={metaLabel}>Last Updated</span>
          <div className="flex items-center gap-1 font-mono text-sm text-zinc-700 dark:text-zinc-300">
            <Clock aria-hidden="true" className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            <span>{server.lastUpdated ? new Date(server.lastUpdated).toLocaleDateString('en-US', { timeZone: 'UTC' }) : 'N/A'}</span>
          </div>
        </div>
      </CardContent>
    </Card>

    {server.requirements && server.requirements.length > 0 && (
      <Card className={cardClass}>
        <CardHeader>
          <CardTitle className={cardTitleClass}>
            <Settings aria-hidden="true" className={titleIconClass} />
            Requirements
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {(server.requirements || []).map((requirement, index) => (
              <li key={index} className="flex items-center gap-2">
                <AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="text-zinc-700 dark:text-zinc-300">{requirement}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    )}

    <Card className={cardClass}>
      <CardHeader>
        <CardTitle className={cardTitleClass}>Links</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <Button
          className={`w-full justify-start ${primaryButton}`}
          onClick={() => { if (server.githubUrl) { void recordResourceClick(server._id, 'mcp'); window.open(withUtm(server.githubUrl), '_blank', 'noopener,noreferrer'); } }}
          disabled={!server.githubUrl}
        >
          <GitBranch aria-hidden="true" className="mr-2 h-4 w-4" />
          GitHub Repository
        </Button>
        {server.documentation && (
          <Button
            variant="outline"
            className={`w-full justify-start font-bold ${outlineButton}`}
            onClick={() => window.open(server.documentation, '_blank')}
          >
            <FileText aria-hidden="true" className="mr-2 h-4 w-4" />
            Documentation
          </Button>
        )}
      </CardContent>
    </Card>
  </div>
);

const ContributorCTA: React.FC<{ serverName: string; githubUrl?: string }> = ({ serverName, githubUrl }) => (
  <div className="mt-16 rounded-lg border border-amber-500/40 bg-amber-50 p-6 shadow-[4px_4px_0_rgb(255_176_32/0.35)] sm:p-8 dark:bg-amber-400/5">
    <div className="text-center">
      <div className="flex items-center justify-center gap-3 mb-4">
        <div className="rounded-md bg-amber-400 p-2 shadow-[3px_3px_0_rgb(23_19_10/0.9)] dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]">
          <Star aria-hidden="true" className="h-6 w-6 fill-zinc-950 text-zinc-950" />
        </div>
        <h3 className="text-2xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Found this server helpful?</h3>
      </div>
      <p className="text-zinc-600 dark:text-zinc-400 mb-6 max-w-2xl mx-auto">
        Help improve the MCP ecosystem! Star the repository, share feedback, or contribute to make it even better.
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
        <Button
          onClick={() => githubUrl && window.open(withUtm(githubUrl), '_blank')}
          className={`flex items-center gap-2 ${primaryButton}`}
          disabled={!githubUrl}
        >
          <Star aria-hidden="true" className="h-4 w-4 fill-current" />
          Star on GitHub
        </Button>
        <Button
          onClick={() => window.open(`https://github.com/hanishrao/collective-ai-tools/issues/new?title=${encodeURIComponent(`Feedback for ${serverName}`)}&body=${encodeURIComponent(`I'd like to share feedback about ${serverName}...`)}`, '_blank')}
          variant="outline"
          className={`flex items-center gap-2 font-bold ${outlineButton}`}
        >
          <MessageSquare aria-hidden="true" className="h-4 w-4" />
          Share Feedback
        </Button>
        <Button
          onClick={() => window.open('https://github.com/hanishrao/collective-ai-tools/issues/new?template=add-mcp-server.md', '_blank')}
          variant="outline"
          className={`flex items-center gap-2 font-bold ${outlineButton}`}
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
          Add Similar Server
        </Button>
      </div>
      <div className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
        <p><strong className="text-zinc-800 dark:text-zinc-200">Tip:</strong> Found an issue or want to suggest improvements? <a href={`https://github.com/hanishrao/collective-ai-tools/issues/new?title=${encodeURIComponent(`Issue with ${serverName}`)}`} className="font-semibold text-amber-700 underline decoration-amber-500/60 underline-offset-2 hover:text-amber-800 dark:text-amber-300 dark:hover:text-amber-200">Open an issue</a></p>
      </div>
    </div>
  </div>
);

const MCPServerDetail: React.FC = () => {
  const { serverId } = useParams<{ serverId: string }>();
  const navigate = useNavigate();
  
  const initial = usePublicData<{ data: MCPServer[] }>(`/api/mcp?id=${encodeURIComponent(serverId || '')}&limit=1`);
  const [server, setServer] = useState<MCPServer | null>(initial?.data[0] ?? null);
  const [loading, setLoading] = useState<boolean>(!initial);
  const [error, setError] = useState<string | null>(null);
  const [readmeContent, setReadmeContent] = useState<string | null>(null);
  const [readmeBaseUrl, setReadmeBaseUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    async function loadServer() {
        if (!serverId) return;
        setLoading(!initial);
        try {
            // Fetch by ID using the new API filter
            const response = await fetchMCPServers({ id: serverId });
            if (response.data && response.data.length > 0) {
                const serverData = response.data[0];
                setServer(serverData);
                void recordResourceView(serverData._id, 'mcp');
                
                if (
                    serverData.githubUrl &&
                    (() => {
                        try {
                            const host = new URL(serverData.githubUrl).hostname.toLowerCase();
                            return host === 'github.com' || host.endsWith('.github.com');
                        } catch {
                            return false;
                        }
                    })()
                ) {
                    fetchGithubData(serverData.githubUrl);
                }
            } else {
                setError('Server not found');
            }
        } catch (err) {
             
            console.error(err);
            setError('Failed to load server details');
        } finally {
            setLoading(false);
        }
    }
    loadServer();
  }, [serverId, initial]);

  async function fetchGithubData(githubUrl: string) {
      try {
        const parts = githubUrl.split('github.com/')[1].split('/');
        const owner = parts[0];
        const repo = parts[1];
        
        // Parallel fetch for Data and README
        const [repoRes, readmeResMaster, readmeResMain] = await Promise.all([
             fetch(`https://api.github.com/repos/${owner}/${repo}`),
             fetch(`https://raw.githubusercontent.com/${owner}/${repo}/master/README.md`),
             fetch(`https://raw.githubusercontent.com/${owner}/${repo}/main/README.md`)
        ]);

        // Update Metadata
        if (repoRes.ok) {
            const repoData = await repoRes.json();
            setServer(prev => {
                if (!prev) return null;
                return {
                    ...prev,
                    stars: repoData.stargazers_count,
                    license: repoData.license?.name || prev.license || 'Unknown',
                    // If GitHub gives a language, use it (it's a string). The UI handles string or object.
                    // We prefer the GitHub source of truth.
                    language: repoData.language ? { name: repoData.language, _id: 'gh', slug: repoData.language.toLowerCase() } : prev.language,
                    lastUpdated: repoData.pushed_at,
                    author: repoData.owner?.login || prev.author
                } as MCPServer;
            });
        }

        // Update README and Base URL
        if (readmeResMaster.ok) {
            setReadmeContent(await readmeResMaster.text());
            setReadmeBaseUrl(`https://raw.githubusercontent.com/${owner}/${repo}/master/`);
        } else if (readmeResMain.ok) {
            setReadmeContent(await readmeResMain.text());
            setReadmeBaseUrl(`https://raw.githubusercontent.com/${owner}/${repo}/main/`);
        }

      } catch (err) {
           
          console.error("Failed to fetch from GitHub", err);
      }
  }

  // Helper to resolve relative URLs to GitHub Raw
  const resolveUrl = (url: string | undefined) => {
      if (!url) return '';
      if (url.startsWith('http') || url.startsWith('//') || url.startsWith('data:')) return url;
      if (!readmeBaseUrl) return url;
      // Remove leading slash if present to join cleanly
      const cleanUrl = url.startsWith('/') ? url.slice(1) : url;
      return `${readmeBaseUrl}${cleanUrl}`;
  };

  if (loading) {
    return (
        <div className="mx-auto flex min-h-screen max-w-7xl items-center justify-center px-3 py-6 pt-24 text-zinc-950 sm:px-4 sm:py-8 lg:px-8 dark:text-zinc-50">
             <div role="status" aria-label="Loading server" className="h-8 w-8 animate-spin rounded-full border-2 border-zinc-300 border-t-amber-500 dark:border-zinc-700 dark:border-t-amber-400"></div>
        </div>
    );
  }

  if (error || !server) {
    return (
      <div className="mx-auto max-w-7xl px-3 py-6 pt-24 text-zinc-950 sm:px-4 sm:py-8 lg:px-8 dark:text-zinc-50">
        <div className="py-20 text-center">
          <AlertCircle aria-hidden="true" className="mx-auto mb-6 h-16 w-16 text-amber-500" />
          <h1 className="mb-4 text-3xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">Server Not Found</h1>
          <p className="text-zinc-600 dark:text-zinc-400 mb-8">
            The MCP server you&rsquo;re looking for doesn&rsquo;t exist or has been removed.
          </p>
          <Button onClick={() => navigate('/mcp-catalog')} variant="outline" className={`font-bold ${outlineButton}`}>
            <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />
            Back to MCP Catalog
          </Button>
        </div>
      </div>
    );
  }

  // Safe checks for populated fields
  const languageName = server.language?.name;
  const categoryName = server.categories?.[0]?.name;


  return (
    <>
      <SEO
        title={`${server.name} - MCP Server | Collective AI Tools`}
        description={server.description}
        keywords={`${server.name}, ${(server.tags || []).join(', ')}, MCP server, Model Context Protocol, AI tool`}
        url={`https://collectiveai.tools/mcp-catalog/${server.id}`}
        type="article"
        structuredData={mcpStructuredData(server, `/mcp-catalog/${server.id}`)}
      />
      
      <div className="mx-auto max-w-7xl px-3 py-6 pt-24 text-zinc-950 sm:px-4 sm:py-8 lg:px-8 dark:text-zinc-50">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex flex-wrap items-center gap-1 font-mono text-xs text-zinc-500 dark:text-zinc-400">
            <li>
              <button
                type="button"
                onClick={() => navigate('/mcp-catalog')}
                className="inline-flex items-center gap-1.5 rounded-sm font-semibold hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:text-amber-300"
              >
                <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                Back to MCP Catalog
              </button>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="max-w-full truncate font-bold text-zinc-800 dark:text-zinc-200">
              {server.name}
            </li>
          </ol>
        </nav>

        {/* Header */}
        <div className="mb-8">
          <div className="mb-6 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 items-start gap-4 sm:gap-5">
              <ListingLogo
                title={server.name}
                logoUrl={server.logoUrl}
                url={server.githubUrl || server.url}
                className="h-16 w-16 text-xl sm:h-20 sm:w-20 sm:text-2xl"
              />
              <div className="min-w-0 flex-1">
                <p className="mb-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  {server.type}
                  {server.isOfficial ? ' · Official' : ''}
                </p>
                <h1 className="mb-2 break-words text-3xl font-black tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">
                  {server.name}
                </h1>
                <p className="text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {server.description}
                </p>
                <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                  <div className="flex items-center gap-1.5">
                    <Star aria-hidden="true" className="h-4 w-4 fill-amber-400 text-amber-500" />
                    <dt className="sr-only">GitHub stars</dt>
                    <dd className="font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      {(server.stars ?? 0).toLocaleString('en-US')} stars
                    </dd>
                  </div>
                  {server.license && (
                    <div className="flex items-center gap-1.5">
                      <dt className={metaLabel}>License</dt>
                      <dd className="font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">{server.license}</dd>
                    </div>
                  )}
                  {languageName && (
                    <div className="flex items-center gap-1.5">
                      <dt className={metaLabel}>Language</dt>
                      <dd className="font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">{languageName}</dd>
                    </div>
                  )}
                  {server.author && (
                    <div className="flex items-center gap-1.5">
                      <dt className={metaLabel}>Author</dt>
                      <dd className="break-words font-mono text-sm font-bold text-zinc-950 dark:text-zinc-50">{server.author}</dd>
                    </div>
                  )}
                </dl>
              </div>
            </div>
            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <Button
                size="lg"
                onClick={() => { if (server.githubUrl) { void recordResourceClick(server._id, 'mcp'); window.open(withUtm(server.githubUrl), '_blank', 'noopener,noreferrer'); } }}
                className={`flex-1 items-center gap-2 sm:flex-none ${primaryButton}`}
                disabled={!server.githubUrl}
              >
                <GitBranch aria-hidden="true" className="h-4 w-4" />
                View on GitHub
              </Button>
              <Button
                size="lg"
                onClick={async () => {
                  if (server.githubUrl) {
                    try {
                      await navigator.clipboard.writeText(server.githubUrl);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 2000);
                    } catch {
                      setCopied(false);
                    }
                  }
                }}
                variant="outline"
                className={`flex-1 items-center gap-2 font-bold sm:flex-none ${outlineButton}`}
                disabled={!server.githubUrl}
                aria-live="polite"
              >
                {copied ? (
                  <Check aria-hidden="true" className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                ) : (
                  <Copy aria-hidden="true" className="h-4 w-4" />
                )}
                {copied ? 'Copied' : 'Copy URL'}
              </Button>
            </div>
          </div>

          {/* Badges */}
          <div className="mb-6 flex flex-wrap gap-2">
            {server.isOfficial && (
              <span className="inline-flex items-center gap-1 rounded-[3px] border border-emerald-600/30 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-black uppercase tracking-wide text-emerald-800 dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-300">
                <CheckCircle aria-hidden="true" className="h-3 w-3" />
                Official
              </span>
            )}
            {languageName && <span className={chipClass}>{languageName}</span>}
            <span className={chipClass}>{server.type}</span>
            {categoryName && <span className={chipClass}>{categoryName}</span>}
            {server.location && <span className={chipClass}>{server.location}</span>}
            {server.license && <span className={chipClass}>{server.license}</span>}
          </div>

          {/* Stats */}
          <div className="mb-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Card className={`${cardClass} transition-colors hover:border-amber-500/60 dark:hover:border-amber-400/50`}>
              <CardContent className="p-4 text-center sm:p-6">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <Star aria-hidden="true" className="h-6 w-6 fill-amber-400 text-amber-500" />
                  <span className="font-mono text-2xl font-black tabular-nums text-zinc-950 sm:text-3xl dark:text-zinc-50">{server.rating ?? 'N/A'}</span>
                </div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Rating</p>
              </CardContent>
            </Card>
            <Card className={`${cardClass} transition-colors hover:border-amber-500/60 dark:hover:border-amber-400/50`}>
              <CardContent className="p-4 text-center sm:p-6">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <GitBranch aria-hidden="true" className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                  <span className="font-mono text-2xl font-black tabular-nums text-zinc-950 sm:text-3xl dark:text-zinc-50">
                    {(server.stars ?? 0) >= 1000
                      ? `${((server.stars ?? 0) / 1000).toFixed(1)}K`
                      : (server.stars ?? 0).toLocaleString('en-US')}
                  </span>
                </div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">GitHub Stars</p>
              </CardContent>
            </Card>
            <Card className={`${cardClass} transition-colors hover:border-amber-500/60 dark:hover:border-amber-400/50`}>
              <CardContent className="p-4 text-center sm:p-6">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <Calendar aria-hidden="true" className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                  <span className="font-mono text-2xl font-black text-zinc-950 sm:text-3xl dark:text-zinc-50">
                    {server.addedDate ? new Date(server.addedDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'N/A'}
                  </span>
                </div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Added</p>
              </CardContent>
            </Card>
            <Card className={`${cardClass} transition-colors hover:border-amber-500/60 dark:hover:border-amber-400/50`}>
              <CardContent className="p-4 text-center sm:p-6">
                <div className="mb-2 flex items-center justify-center gap-2">
                  <BadgeCheck aria-hidden="true" className="h-6 w-6 text-amber-600 dark:text-amber-400" />
                  <span className="break-words text-2xl font-black tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">
                    {server.isOfficial ? 'Official' : 'Community'}
                  </span>
                </div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Status</p>
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-8">
            {/* Description */}
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>
                  <FileText aria-hidden="true" className={titleIconClass} />
                  Description
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="prose max-w-none break-words text-zinc-700 dark:prose-invert dark:text-zinc-300">
                  <ReactMarkdown
                    rehypePlugins={[rehypeRaw, rehypeSanitize]}
                    remarkPlugins={[remarkGfm]}
                    components={buildReadmeComponents(resolveUrl)}
                  >
                    {readmeContent || server.longDescription || server.description}
                  </ReactMarkdown>
                </div>
              </CardContent>
            </Card>

            {/* Features */}
            {server.features && server.features.length > 0 && (
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>
                  <Zap aria-hidden="true" className={titleIconClass} />
                  Features
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(server.features || []).map((feature, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <CheckCircle aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                      <span className="text-zinc-700 dark:text-zinc-300">{feature}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
            )}

            {/* Tags */}
            <Card className={cardClass}>
              <CardHeader>
                <CardTitle className={cardTitleClass}>Tags</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-x-3 gap-y-1.5 font-mono text-sm text-zinc-500 dark:text-zinc-400">
                  {(server.tags || []).map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <MCPServerSidebar server={server} languageName={languageName} />
        </div>

        {/* Reviews Section */}
        <div className="mt-8">
            <Card className={cardClass}>
                <CardContent className="p-5 sm:p-6">
                    <ReviewSection targetId={server._id || server.id} targetType="mcp" />
                </CardContent>
            </Card>
        </div>

        {/* Badge Section */}
        <Card className={`${cardClass} mt-8`}>
          <CardHeader><CardTitle className={cardTitleClass}>Add a badge to your site</CardTitle></CardHeader>
          <CardContent><BadgeEmbed kind='mcp' id={server.id} name={server.name} /></CardContent>
        </Card>

        {/* Contributor Section */}
        <ContributorCTA serverName={server.name} githubUrl={server.githubUrl} />
      </div>
    </>
  );
};

export default MCPServerDetail;
