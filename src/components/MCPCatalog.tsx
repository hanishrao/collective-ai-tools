/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React, { useState, useEffect } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { useSearchParams } from 'react-router-dom';
import { recordResourceClick } from '@/lib/engagement';
import { withUtm } from '@/lib/outbound';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
  Search, 
  Filter, 
  Globe, 
  ChevronDown,
  ExternalLink,
  User,
  ArrowUpDown,
  Database,
  ArrowRight
} from 'lucide-react';
import PageHeader from './PageHeader';
import SEO from './SEO';
import { listStructuredData } from '../../ssr/structured-data.mjs';
import { fetchMCPServers, fetchFilters, MCPServer, FilterOption } from '@/lib/api';
import { Select } from './ui/select';
import { ListingLogo } from './listing/ListingLogo';
import { Link } from 'react-router-dom';

const MCPCatalog: React.FC = () => {
  const [params] = useSearchParams();
  // Filter States
  const [searchTerm, setSearchTerm] = useState(() => params.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState('all'); // Slug
  const [selectedType, setSelectedType] = useState(() => params.get('type') === 'client' ? 'client' : 'all');
  const [sortBy, setSortBy] = useState('newest');
  const [showFilters, setShowFilters] = useState(false);

  // Data States
  const [categories, setCategories] = useState<FilterOption[]>([]);
  const initial = usePublicData<{ data: MCPServer[]; pagination?: { total: number } }>('/api/mcp?limit=20');
  const [displayedServers, setDisplayedServers] = useState<MCPServer[]>(initial?.data.slice(0, 20) ?? []);
  const [loading, setLoading] = useState(!initial);
  
  // Pagination State
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(Math.max(1, Math.ceil((initial?.pagination?.total ?? initial?.data.length ?? 0) / 20)));
  const ITEMS_PER_PAGE = 20;

  // Initial Data Load (Filters & Highlights)
  useEffect(() => {
    fetchFilters().then(data => {
        setCategories(data.categories);
     
    }).catch(console.error);

  }, []);

  // Debounce search
  const [debouncedSearch, setDebouncedSearch] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
        setDebouncedSearch(searchTerm);
        setPage(1); // Reset page on new search
    }, 400);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch Servers on Filter Change
  useEffect(() => {
    setLoading(!initial);
    
    // Convert 'all' to undefined for API
    const typeParam = selectedType === 'all' ? undefined : (selectedType === 'MCP Client' ? 'client' : 'server');
    const catParam = selectedCategory === 'all' ? undefined : selectedCategory;
    
    fetchMCPServers({
        page,
        limit: ITEMS_PER_PAGE,
        search: debouncedSearch,
        category: catParam,
        type: typeParam,
        sort: sortBy
    }).then(response => {
        setDisplayedServers(response.data);
        setTotalPages(response.pagination.totalPages);
        setLoading(false);
    }).catch(err => {
         
        console.error('Failed to fetch servers:', err);
        setLoading(false);
        setDisplayedServers([]);
    });

  }, [debouncedSearch, selectedCategory, selectedType, sortBy, page, initial]);

  // Handlers
  const handlePageChange = (newPage: number) => {
      setPage(newPage);
      window.scrollTo({ top: 0, behavior: 'smooth' });
  };


  const renderCard = (server: MCPServer, index: number) => {
    const rank = (page - 1) * ITEMS_PER_PAGE + index + 1;
    return (
      <article
        key={server._id || server.id}
        className="group relative flex min-h-[76px] items-center gap-3 border-b border-black/8 bg-white px-3 py-3 transition-colors last:border-b-0 hover:bg-amber-50/70 dark:border-white/8 dark:bg-[#14120e] dark:hover:bg-amber-400/5 sm:gap-4 sm:px-4"
      >
        <span aria-label={`Rank ${rank}`} className={`w-8 shrink-0 text-center font-mono text-sm font-black tabular-nums ${rank <= 3 ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-400 dark:text-zinc-500'}`}>
          {String(rank).padStart(2, '0')}
        </span>
        <ListingLogo title={server.name} logoUrl={server.logoUrl} url={server.githubUrl ?? server.url} />
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 text-[15px] font-bold leading-tight text-zinc-950 dark:text-zinc-50">
              <Link
                to={`/mcp-catalog/${server.id || server._id}`}
                className="truncate after:absolute after:inset-0 focus:outline-hidden focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-amber-500"
              >
                {server.name}
              </Link>
            </h3>
            {server.isOfficial && (
              <Badge className="border-0 bg-zinc-950 px-1.5 py-0 font-mono text-[10px] font-black uppercase text-amber-300 dark:bg-amber-400 dark:text-zinc-950">Official</Badge>
            )}
            <span className="rounded-[3px] border border-amber-600/40 bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-black uppercase text-amber-950 dark:border-amber-400/40 dark:bg-amber-400/15 dark:text-amber-200">
              {server.location ?? server.type}
            </span>
          </div>
          <p className="mt-0.5 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">{server.description}</p>
          <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 font-mono text-[11px] text-zinc-500">
            <span className="inline-flex items-center gap-1"><User aria-hidden="true" className="h-3 w-3" />{server.author}</span>
            {server.categories?.[0]?.name && <span className="truncate">{server.categories[0].name}</span>}
            {(server.stars || 0) > 0 && <span className="font-bold text-amber-700 dark:text-amber-300">★ {server.stars?.toLocaleString()}</span>}
            {server.tags?.slice(0, 2).map((tag) => <span key={tag} className="hidden truncate sm:inline">#{tag}</span>)}
          </div>
        </div>
        <div className="relative z-10 flex shrink-0 items-center gap-1">
          {server.url && (
            <a href={withUtm(server.url)} onClick={() => { void recordResourceClick(server._id, selectedType === 'client' ? 'client' : 'mcp'); }} target="_blank" rel="noopener noreferrer" className="rounded-md p-2 text-zinc-400 hover:bg-black/5 hover:text-amber-700 dark:hover:bg-white/8 dark:hover:text-amber-300" title="Visit Website" aria-label={`Visit ${server.name} website`}>
              <Globe className="h-4 w-4" />
            </a>
          )}
          {server.githubUrl && (
            <a href={withUtm(server.githubUrl)} onClick={() => { void recordResourceClick(server._id, selectedType === 'client' ? 'client' : 'mcp'); }} target="_blank" rel="noopener noreferrer" className="rounded-md p-2 text-zinc-400 hover:bg-black/5 hover:text-zinc-950 dark:hover:bg-white/8 dark:hover:text-zinc-50" title="View Source" aria-label={`View ${server.name} source`}>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
          <span aria-hidden="true" className="hidden items-center gap-1 text-sm font-semibold text-zinc-500 group-hover:text-amber-700 dark:group-hover:text-amber-300 sm:inline-flex">Details <ArrowRight className="h-4 w-4" /></span>
        </div>
      </article>
    );
  };

  return (
    <>
      <SEO
        title="MCP Servers Catalog | Collective AI Tools"
        description="Browse Model Context Protocol servers and clients for Claude, Cursor, Codex, and other AI agents, with authors, categories, and GitHub stars."
        keywords="MCP servers, MCP clients, Model Context Protocol, AI tools"
        url="https://collectiveai.tools/mcp-catalog"
        type="website"
        structuredData={listStructuredData('MCP Servers Catalog', '/mcp-catalog', displayedServers.map(server => ({ name: server.name, path: `/mcp-catalog/${server.id || server._id}` })))}
      />
      
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-8 md:pb-12 pt-12">
        {/* Header */}
        <PageHeader 
            title="MCP Catalog"
            description="Model Context Protocol servers and clients for Claude, Cursor, Codex, and other AI agents."
            icon={Database}
            accent="amber"
        />

        {/* Search and Filters */}
        <div className="sticky top-20 z-30 rounded-xl border border-black/10 bg-[#fbf8ef]/95 p-4 mb-8 shadow-[4px_4px_0_rgb(255_176_32/0.35)] backdrop-blur dark:border-white/10 dark:bg-[#100e0a]/95">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                type="text"
                placeholder="Search catalog..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 h-10 bg-transparent border-gray-200 dark:border-gray-700"
              />
            </div>
            
            <Button
              variant="outline"
              onClick={() => setShowFilters(!showFilters)}
              className="h-10 px-4 flex items-center gap-2"
            >
              <Filter className="h-4 w-4" />
              Filters
              <ChevronDown className={`h-4 w-4 transition-transform ${showFilters ? 'rotate-180' : ''}`} />
            </Button>

            <div className="relative w-48 hidden md:block">
               <ArrowUpDown className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
               <Select
                 value={sortBy}
                 onChange={setSortBy}
                 options={[
                   { value: 'newest', label: 'Newest Added' },
                   { value: 'rating', label: 'Review Rating' },
                   { value: 'stars', label: 'GitHub Stars' },
                   { value: 'name', label: 'Name (A-Z)' },
                 ]}
                 buttonClassName="w-full pl-10 h-10 border-gray-200 dark:border-gray-700 bg-transparent"
               />
            </div>
          </div>

          {showFilters && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 mt-4 border-t border-gray-100 dark:border-gray-800">
              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500">Category</label>
                <Select
                  value={selectedCategory}
                  onChange={(val) => {
                      setSelectedCategory(val);
                      setPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Categories' },
                    ...categories.map(cat => ({ value: cat.slug, label: cat.name }))
                  ]}
                  buttonClassName="w-full h-10 border-gray-200 dark:border-gray-700 bg-transparent"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-gray-500">Type</label>
                <Select
                  value={selectedType}
                  onChange={(val) => {
                      setSelectedType(val);
                      setPage(1);
                  }}
                  options={[
                    { value: 'all', label: 'All Types' },
                    { value: 'MCP Server', label: 'MCP Server' },
                    { value: 'MCP Client', label: 'MCP Client' },
                  ]}
                  buttonClassName="w-full h-10 border-gray-200 dark:border-gray-700 bg-transparent"
                />
              </div>
              
              <div className="space-y-1 md:hidden">
                <label className="text-xs font-medium text-gray-500">Sort By</label>
                <Select
                 value={sortBy}
                 onChange={setSortBy}
                 options={[
                   { value: 'newest', label: 'Newest Added' },
                   { value: 'rating', label: 'Review Rating' },
                   { value: 'stars', label: 'GitHub Stars' },
                   { value: 'name', label: 'Name (A-Z)' },
                 ]}
                 buttonClassName="w-full h-10 border-gray-200 dark:border-gray-700 bg-transparent"
                />
              </div>
            </div>
          )}
        </div>

        {/* Content Sections */}
        {loading ? (
             <div className="text-center py-20 text-gray-500">Loading...</div>
        ) : displayedServers.length === 0 ? (
          <div className="text-center py-20 text-gray-500">
             No results matching your filters.
          </div>
        ) : (
          <div className="space-y-12">
            <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e]">
                 {displayedServers.map(renderCard)}
            </div>
            
            {/* Pagination Controls */}
            {totalPages > 1 && (
                <div className="flex justify-center gap-4 mt-8">
                     <Button 
                       variant="outline" 
                       disabled={page <= 1} 
                       onClick={() => handlePageChange(page - 1)}
                     >
                        Previous
                     </Button>
                     <span className="flex items-center text-sm text-gray-600">
                        Page {page} of {totalPages}
                     </span>
                     <Button 
                       variant="outline" 
                       disabled={page >= totalPages} 
                       onClick={() => handlePageChange(page + 1)}
                     >
                        Next
                     </Button>
                </div>
            )}
            
          </div>
        )}

      </div>
    </>
  );
};

export default MCPCatalog;
