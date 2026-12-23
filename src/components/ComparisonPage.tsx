import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { fetchAITools, AITool } from '@/lib/api';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from './ui/table';
import { Button } from './ui/button';
import { ListingLogo } from './listing/ListingLogo';
import { PricingBadge } from './listing/PricingBadge';

const chip =
  'inline-flex items-center rounded-[3px] border border-black/10 bg-white px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wide text-zinc-600 dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-300';
const outlineButton =
  'border-black/15 bg-white hover:border-amber-500 hover:bg-amber-50 dark:border-white/15 dark:bg-[#14120e] dark:hover:bg-amber-400/10';
const rowLabel =
  'align-top pt-6 font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400';
import { Card, CardContent } from './ui/card';
import { 
  ArrowLeft, 
  ExternalLink, 
  CheckCircle2, 
  Info,
  Scale
} from 'lucide-react';
import SEO from './SEO';
import { Loader2 } from 'lucide-react';

const PricingCell: React.FC<{ tool: AITool }> = ({ tool }) => (
  <TableCell className="text-center">
    <div className="flex flex-wrap justify-center gap-1.5">
      {tool.pricing && tool.pricing.length > 0 ? (
        tool.pricing.map(p => <PricingBadge key={p.name} pricing={p.name} />)
      ) : (
        <span className="text-zinc-400 italic dark:text-zinc-500">Not specified</span>
      )}
    </div>
  </TableCell>
);

const TagsCell: React.FC<{ tool: AITool }> = ({ tool }) => (
  <TableCell>
    <div className="flex flex-wrap justify-center gap-x-2.5 gap-y-1">
      {tool.tags.map(tag => (
        <span key={tag} className="font-mono text-xs text-zinc-500 dark:text-zinc-400">#{tag}</span>
      ))}
    </div>
  </TableCell>
);

const PopularityCell: React.FC<{ tool: AITool }> = ({ tool }) => (
  <TableCell className="text-center font-medium">
    {tool.tags.includes('popular') || tool.tags.includes('trending') ? (
      <span className="flex items-center justify-center gap-1 font-bold text-amber-700 dark:text-amber-300">
        High <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
      </span>
    ) : (
      <span className="text-zinc-600 dark:text-zinc-400">Moderate</span>
    )}
  </TableCell>
);

const ToolHeaderCell: React.FC<{ tool: AITool; variant?: 'default' | 'outline' }> = ({ tool, variant = 'default' }) => (
  <TableHead className="text-center">
    <div className="flex flex-col items-center gap-2.5 py-4">
      <ListingLogo title={tool.name} logoUrl={tool.logoUrl} url={tool.website || tool.url} className="h-14 w-14 text-base" />
      <span className="break-words text-xl font-black tracking-tight text-zinc-950 dark:text-zinc-50">{tool.name}</span>
      {tool.pricing?.[0] && <PricingBadge pricing={tool.pricing[0].name} />}
      <Button
        size="sm"
        asChild
        variant={variant}
        className={variant === 'default' ? 'font-bold shadow-[3px_3px_0_rgb(23_19_10/0.9)] dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]' : `font-bold ${outlineButton}`}
      >
        <a href={tool.website || tool.url} target="_blank" rel="noopener noreferrer">
          Visit <ExternalLink aria-hidden="true" className="ml-2 h-3 w-3" />
        </a>
      </Button>
    </div>
  </TableHead>
);

const ToolSummaryCard: React.FC<{ tool: AITool; ringClass: string; accentClass: string }> = ({ tool, ringClass, accentClass }) => (
  <Card className={`border-black/10 bg-white text-zinc-950 shadow-none transition-colors dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-50 ${ringClass}`}>
    <CardContent className="pt-6">
      <div className="mb-4 flex items-center gap-3">
        <ListingLogo title={tool.name} logoUrl={tool.logoUrl} url={tool.website || tool.url} />
        <h3 className="min-w-0 break-words text-xl font-black tracking-tight">Why choose {tool.name}?</h3>
      </div>
      <p className="mb-4 leading-relaxed text-zinc-600 dark:text-zinc-400">{tool.description}</p>
      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {tool.tags.slice(0, 5).map(tag => (
          <div key={tag} className={`flex items-center gap-1 font-mono text-sm font-semibold ${accentClass}`}>
            <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" /> {tag}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

const ComparisonPage: React.FC = () => {
  const { comparisonId } = useParams<{ comparisonId: string }>();
  const [tools, setTools] = useState<AITool[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Parse comparisonId (e.g., "cursor-vs-windsurf")
  const [slugA, slugB] = useMemo(() => {
    if (!comparisonId) return [null, null];
    const parts = comparisonId.split('-vs-');
    return [parts[0], parts[1]];
  }, [comparisonId]);

  useEffect(() => {
    const loadTools = async () => {
      try {
        setIsLoading(true);
        // Fetch tools to find matches
        // In a real app, we'd have an endpoint to fetch by slug directly
        const response = await fetchAITools({ limit: 5000 });
        
        const toolA = response.data.find(t => 
          t.name.toLowerCase().replace(/\s+/g, '-') === slugA
        );
        const toolB = response.data.find(t => 
          t.name.toLowerCase().replace(/\s+/g, '-') === slugB
        );

        if (!toolA || !toolB) {
          setError('One or both tools could not be found for comparison.');
        } else {
          setTools([toolA, toolB]);
        }
      } catch (err) {
         
        console.error('Failed to load comparison tools:', err);
        setError('An error occurred while loading the comparison.');
      } finally {
        setIsLoading(false);
      }
    };

    if (slugA && slugB) {
      loadTools();
    }
  }, [slugA, slugB]);

  if (isLoading) {
    return (
      <div className="min-h-screen pt-24 flex items-center justify-center">
        <div className="text-center">
          <Loader2 aria-hidden="true" className="mx-auto mb-4 h-10 w-10 animate-spin text-amber-500" />
          <p role="status" className="text-zinc-500 dark:text-zinc-400">Loading comparison details...</p>
        </div>
      </div>
    );
  }

  if (error || tools.length < 2) {
    return (
      <div className="min-h-screen bg-[#fbf8ef] px-4 pt-24 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50">
        <div className="max-w-7xl mx-auto py-12 text-center">
          <Info aria-hidden="true" className="mx-auto mb-4 h-12 w-12 text-amber-500" />
          <h2 className="mb-4 text-2xl font-black tracking-tight">{error || 'Something went wrong'}</h2>
          <Button asChild variant="outline" className={`font-bold ${outlineButton}`}>
            <Link to="/tools">
              <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" /> Back to Tools
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const [toolA, toolB] = tools;

  return (
    <div className="min-h-screen bg-[#fbf8ef] px-4 pb-20 pt-24 text-zinc-950 dark:bg-[#100e0a] dark:text-zinc-50">
      <SEO 
        title={`${toolA.name} vs ${toolB.name} Comparison | Collective AI Tools`}
        description={`Compare ${toolA.name} and ${toolB.name} side-by-side. See features, pricing, and which AI tool is better for your needs.`}
      />
      
      <div className="max-w-7xl mx-auto">
        {/* Navigation */}
        <Link 
          to="/tools" 
          className="mb-8 inline-flex items-center text-sm font-semibold text-zinc-600 transition-colors hover:text-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:text-zinc-400 dark:hover:text-amber-300"
        >
          <ArrowLeft aria-hidden="true" className="mr-2 h-4 w-4" />
          Back to Directory
        </Link>

        {/* Header */}
        <div className="mb-12 text-center">
          <p className="mb-4 flex items-center justify-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
            <Scale aria-hidden="true" className="h-4 w-4" /> Head to head
          </p>
          <h1 className="mb-4 break-words text-4xl font-black tracking-tight text-zinc-950 md:text-5xl dark:text-zinc-50">
            {toolA.name}{' '}
            <span className="mx-1 inline-block -rotate-2 rounded-[3px] bg-amber-400 px-2 py-0.5 align-middle font-mono text-xl font-black uppercase text-zinc-950 shadow-[3px_3px_0_rgb(23_19_10/0.9)] md:text-2xl dark:shadow-[3px_3px_0_rgb(255_176_32/0.35)]">
              vs
            </span>{' '}
            {toolB.name}
          </h1>
          <p className="mx-auto max-w-2xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
            A comprehensive side-by-side comparison to help you choose the right tool for your workflow.
          </p>
        </div>

        {/* Comparison Table */}
        <Card className="overflow-hidden border-black/10 bg-white text-zinc-950 shadow-[6px_6px_0_rgb(255_176_32/0.35)] dark:border-white/10 dark:bg-[#14120e] dark:text-zinc-50">
          <CardContent className="p-0">
            <Table className="min-w-[640px]">
              <TableHeader className="bg-amber-50/70 dark:bg-white/5">
                <TableRow>
                  <TableHead className="w-[200px] font-mono text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">Feature</TableHead>
                  <ToolHeaderCell tool={toolA} />
                  <ToolHeaderCell tool={toolB} variant="outline" />
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className={rowLabel}>Description</TableCell>
                  <TableCell className="pt-6 align-top leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {toolA.description}
                  </TableCell>
                  <TableCell className="pt-6 align-top leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {toolB.description}
                  </TableCell>
                </TableRow>
                
                <TableRow>
                  <TableCell className={rowLabel}>Category</TableCell>
                  <TableCell className="text-center">
                    <div className="flex flex-wrap justify-center gap-1">
                      {toolA.categories && toolA.categories.length > 0
                        ? toolA.categories.map(c => <span key={c._id} className={chip}>{c.name}</span>)
                        : <span className={chip}>General</span>}
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex flex-wrap justify-center gap-1">
                      {toolB.categories && toolB.categories.length > 0
                        ? toolB.categories.map(c => <span key={c._id} className={chip}>{c.name}</span>)
                        : <span className={chip}>General</span>}
                    </div>
                  </TableCell>
                </TableRow>

                <TableRow>
                  <TableCell className={rowLabel}>Pricing</TableCell>
                  <PricingCell tool={toolA} />
                  <PricingCell tool={toolB} />
                </TableRow>

                <TableRow>
                  <TableCell className={rowLabel}>Tags & Capabilities</TableCell>
                  <TagsCell tool={toolA} />
                  <TagsCell tool={toolB} />
                </TableRow>

                <TableRow>
                  <TableCell className={rowLabel}>Popularity</TableCell>
                  <PopularityCell tool={toolA} />
                  <PopularityCell tool={toolB} />
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Summary Sections */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
           <ToolSummaryCard
             tool={toolA}
             ringClass="hover:border-amber-500 dark:hover:border-amber-400/60"
             accentClass="text-amber-700 dark:text-amber-300"
           />
           <ToolSummaryCard
             tool={toolB}
             ringClass="hover:border-zinc-950 dark:hover:border-zinc-50"
             accentClass="text-zinc-800 dark:text-zinc-200"
           />
        </div>

        {/* FAQ/Recommendation */}
        <div className="mt-16 text-center">
            <h2 className="mb-6 text-3xl font-black tracking-tight">Our Recommendation</h2>
            <div className="mx-auto max-w-3xl rounded-lg border border-amber-500/40 bg-amber-50 p-6 shadow-[4px_4px_0_rgb(255_176_32/0.35)] dark:bg-amber-400/5">
               <p className="leading-relaxed text-zinc-700 dark:text-zinc-300">
                  While both <strong>{toolA.name}</strong> and <strong>{toolB.name}</strong> are top-tier AI tools, your choice depends on your specific use case.
                  If you prioritize <strong>{toolA.tags[0]}</strong>, then {toolA.name} is likely the better fit.
                  However, for workflows heavily involving <strong>{toolB.tags[0]}</strong>, we recommend giving {toolB.name} a try.
               </p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default ComparisonPage;
