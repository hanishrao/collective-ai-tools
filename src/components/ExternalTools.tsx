import React, { useState, useEffect, useMemo } from 'react';
import { usePublicData } from '@/context/PublicDataContext';
import { useSearchParams } from 'react-router-dom';
import { fetchAITools, AITool } from '@/lib/api';
import ToolCard from './tools/ToolCard';
import ToolFilters from './tools/ToolFilters';
import { Tool, Category, Tag } from '@/types/tools';
import { captureEvent } from '@/lib/analytics';
import SEO from './SEO';
import { listStructuredData } from '../../ssr/structured-data.mjs';
import { Button } from './ui/button';
import { Loader2, AlertCircle, Scale, X, ArrowRight, Wrench } from 'lucide-react';
import PageHeader from './PageHeader';
import { useFavorites } from '@/hooks/useFavorites';

import { useNavigate } from 'react-router-dom';

// Helpers
const CLICKS_KEY = 'toolClicks';
const COMPARE_LIMIT = 2;

const ExternalTools: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category');

  // State
  const initialEndpoint = initialCategory
    ? `/api/ai-tools?limit=48&category=${encodeURIComponent(initialCategory.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''))}`
    : '/api/ai-tools?limit=48';
  const initial = usePublicData<{ data: AITool[] }>(initialEndpoint);
  const [tools, setTools] = useState<Tool[]>(() => (initial?.data ?? []).map(t => ({
    _id: t._id, name: t.name, url: t.website || t.url, description: t.description,
    tags: t.tags || [], category: t.categories?.[0]?.name || 'Uncategorized',
    addedDate: t.addedDate, clickCount: 0, views: t.recordedViews ?? 0, pricing: t.pricing?.[0]?.name, logoUrl: t.logoUrl,
  })));
  const [isLoading, setIsLoading] = useState(!initial);
  const [error, setError] = useState<string | null>(null);

  // Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || '');
  const [showFavorites, setShowFavorites] = useState(false);
  const [activeTags, setActiveTags] = useState<Set<string>>(new Set());
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(
    initialCategory ? new Set([initialCategory]) : new Set()
  );

  // Persistent State (Favorites & Clicks)
  const { favorites, toggleFavorite: toggleFavStorage, canSave } = useFavorites('tool');
  const [comparingTools, setComparingTools] = useState<Tool[]>([]);
  const navigate = useNavigate();

  // Actions
  const toggleCompare = (tool: Tool) => {
    setComparingTools(prev => {
      const isAlreadyComparing = prev.some(t => t.name === tool.name);
      if (isAlreadyComparing) {
        return prev.filter(t => t.name !== tool.name);
      }
      if (prev.length >= COMPARE_LIMIT) {
        return [prev[0], tool];
      }
      return [...prev, tool];
    });
  };

  const startComparison = () => {
    if (comparingTools.length < 2) return;
    const slugA = comparingTools[0].name.toLowerCase().replace(/\s+/g, '-');
    const slugB = comparingTools[1].name.toLowerCase().replace(/\s+/g, '-');
    navigate(`/compare/${slugA}-vs-${slugB}`);
  };

  // Load Initial Data
  useEffect(() => {
    const loadData = async () => {
      try {
        setIsLoading(!initial);
        // shortcut: whole catalog in one request for client-side filtering; move to server-side filtering before it nears 5000.
        const response = await fetchAITools({ limit: 5000 });
        
        // Load local storage data
        const savedClicks = JSON.parse(localStorage.getItem(CLICKS_KEY) || '{}');

        // Map API tools to internal Tool interface and merge analytics
        const mappedTools: Tool[] = response.data.map((t: AITool) => ({
          _id: t._id,
          name: t.name,
          url: t.website || t.url,
          description: t.description,
          tags: t.tags || [],
          category: t.categories?.[0]?.name || 'Uncategorized',
          addedDate: t.addedDate,
          clickCount: savedClicks[t.website || t.url]?.count || 0,
          views: t.recordedViews ?? 0,
          pricing: t.pricing?.[0]?.name,
          logoUrl: t.logoUrl
        }));

        setTools(mappedTools);
      } catch (err) {
        console.error('Failed to load tools:', err);
        setError('Failed to load tools. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [initial]);

  // Update URL tags when category changes
  useEffect(() => {
    if (initialCategory && !selectedCategory) {
       setSelectedCategory(initialCategory);
       setExpandedCategories(new Set([initialCategory]));
    }
  }, [initialCategory]);


  // Actions
  const toggleFavorite = (tool: Tool) => {
    toggleFavStorage(tool.name);
  };

  const trackClick = (tool: Tool) => {
    const savedClicks = JSON.parse(localStorage.getItem(CLICKS_KEY) || '{}');
    const url = tool.url;
    
    if (!savedClicks[url]) {
      savedClicks[url] = { count: 0, lastClicked: new Date().toISOString() };
    }
    savedClicks[url].count += 1;
    savedClicks[url].lastClicked = new Date().toISOString();
    
    localStorage.setItem(CLICKS_KEY, JSON.stringify(savedClicks));
    
    // Update local state to reflect click immediately
    setTools(prev => prev.map(t => 
      t.url === url ? { ...t, clickCount: savedClicks[url].count } : t
    ));

    captureEvent(tool._id ? 'tool_detail_open' : 'tool_click', { url, name: tool.name });
  };

  const toggleTag = (tag: string) => {
     setActiveTags(prev => {
       const next = new Set(prev);
       if (next.has(tag)) next.delete(tag);
       else next.add(tag);
       return next;
     });
  };

  const clearFilters = () => {
    setSearchTerm('');
    setSelectedCategory('');
    setShowFavorites(false);
    setActiveTags(new Set());
    setExpandedCategories(new Set());
  };

  const toggleCategoryExpand = (catId: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };


  // Derived Data (Memoized)
  const { filteredCategories, allCategories, allTags } = useMemo(() => {
    if (tools.length === 0) return { filteredCategories: [], allCategories: [], allTags: [] };

    // 1. Calculate Aggregates (Tags, Categories)
    const categoryMap = new Map<string, Tool[]>();
    const tagCountMap = new Map<string, number>();

    tools.forEach(tool => {
       const cat = tool.category || 'Uncategorized';
       if (!categoryMap.has(cat)) categoryMap.set(cat, []);
       categoryMap.get(cat)?.push(tool);

       tool.tags.forEach(tag => {
          tagCountMap.set(tag, (tagCountMap.get(tag) || 0) + 1);
       });
    });

    const categoriesList: Category[] = Array.from(categoryMap.entries()).map(([name, categoryTools]) => ({
       name,
       id: name, // Using name as ID for simplicity
       tools: categoryTools
    })).sort((a, b) => a.name.localeCompare(b.name));

    const tagsList: Tag[] = Array.from(tagCountMap.entries())
       .map(([name, count]) => ({ name, count }))
       .sort((a, b) => b.count - a.count);

    // 2. Filter Tools
    const filteredCats = categoriesList.map(cat => {
      const filteredTools = cat.tools.filter(tool => {
        // Search
        const searchLower = searchTerm.toLowerCase();
        if (searchTerm && !tool.name.toLowerCase().includes(searchLower) && !tool.description.toLowerCase().includes(searchLower)) {
           return false;
        }
        
        // Category
        if (selectedCategory && tool.category !== selectedCategory) return false;

        // Favorites
        if (showFavorites && !favorites.has(tool.name)) return false;

        // Tags
        if (activeTags.size > 0 && !tool.tags.some(t => activeTags.has(t))) return false;

        return true;
      });
      return { ...cat, tools: filteredTools };
    }).filter(cat => cat.tools.length > 0);
    
    return {
      filteredCategories: filteredCats,
      allCategories: categoriesList,
      allTags: tagsList
    };
  }, [tools, searchTerm, selectedCategory, showFavorites, activeTags, favorites]);


  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="text-center max-w-md mx-auto">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Failed to load tools</h2>
          <p className="text-gray-600 dark:text-gray-400 mb-6">{error}</p>
          <button 
             onClick={() => window.location.reload()}
             className="px-6 py-2 bg-zinc-950 text-amber-300 rounded-lg hover:bg-zinc-800 dark:bg-amber-400 dark:text-zinc-950 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <SEO
        title="AI Tools Directory — Pricing Checked | Collective AI Tools"
        description="Browse the open index of AI tools by category and pricing tier. Community curated, pricing checked, no pay-to-rank."
        url="https://collectiveai.tools/tools"
        type="website"
        structuredData={listStructuredData('AI Tools Directory', '/tools', tools.slice(0, 100).map(tool => ({ name: tool.name, path: tool._id ? `/tools/${tool._id}` : '/tools' })))}
      />

      <div className="min-h-screen pt-12 pb-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto">
          
          {/* Header */}
          <PageHeader 
             title="Tools Directory"
             description="Browse AI tools by category and pricing tier. Pricing is checked during community review; rank is never for sale."
             icon={Wrench}
          />

          {/* New Filter Component */}
          <ToolFilters
             searchTerm={searchTerm}
             onSearchChange={setSearchTerm}
             selectedCategory={selectedCategory}
             onCategoryChange={setSelectedCategory}
             allCategories={allCategories}
             showFavorites={showFavorites}
             onToggleFavorites={() => setShowFavorites(!showFavorites)}
             activeTags={activeTags}
             onToggleTag={toggleTag}
             allTags={allTags}
             onClearFilters={clearFilters}
          />

          {isLoading ? (
             <div className="flex justify-center py-20">
                <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
             </div>
          ) : (
            <>
              {/* Filtered Results */}
              {filteredCategories.length > 0 ? (
                <div className="space-y-16">
                  {filteredCategories.map(category => (
                    <section key={category.id} id={category.id} className="scroll-mt-24">
                      <div className="flex items-center gap-3 mb-6">
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                          {category.name}
                        </h2>
                        <span className="px-2.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-sm font-medium text-gray-600 dark:text-gray-400">
                          {category.tools.length}
                        </span>
                      </div>
                      
                      <div className="overflow-hidden rounded-xl border border-black/10 bg-white shadow-[4px_4px_0_rgb(23_19_10/0.08)] dark:border-white/10 dark:bg-[#14120e]">
                        {category.tools.slice(0, expandedCategories.has(category.id) ? undefined : 8).map((tool, index) => (
                          <ToolCard
                             key={tool._id ?? tool.name}
                             rank={index + 1}
                             tool={tool}
                             isFavorite={favorites.has(tool.name)}
                             onToggleFavorite={toggleFavorite}
                             canSave={canSave}
                             onTrackClick={trackClick}
                             isComparing={comparingTools.some(t => t.name === tool.name)}
                             onCompareToggle={toggleCompare}
                          />
                        ))}
                      </div>

                      {/* Expand/Collapse Button */}
                      {category.tools.length > 8 && (
                        <div className="mt-8 flex justify-center">
                          <button
                            onClick={() => toggleCategoryExpand(category.id)}
                            className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                          >
                            {expandedCategories.has(category.id) ? (
                              <>Show Less <span className="rotate-180 transform transition-transform">▼</span></>
                            ) : (
                              <>View {category.tools.length - 8} more <span className="transition-transform group-hover:translate-y-0.5">▼</span></>
                            )}
                          </button>
                        </div>
                      )}
                    </section>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <div className="text-6xl mb-4">🔍</div>
                  <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">No tools found</h3>
                  <p className="text-gray-500 dark:text-gray-400">Try adjusting your search or filters to find what you&apos;re looking for.</p>
                </div>
              )}

            </>
          )}
          
        </div>
      </div>

      {/* Comparison Tray */}
      {comparingTools.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 w-[95%] max-w-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
          <div className="bg-white dark:bg-gray-800 border border-amber-400/60 shadow-2xl rounded-2xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 overflow-hidden">
               <div className="hidden sm:flex items-center justify-center p-2 rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                  <Scale className="w-5 h-5" />
               </div>
               <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                  {comparingTools.map((tool) => (
                    <div 
                      key={tool.name} 
                      className="flex items-center gap-2 bg-gray-50 dark:bg-gray-700/50 border border-gray-100 dark:border-gray-700 rounded-full pl-3 pr-1 py-1 whitespace-nowrap"
                    >
                      <span className="text-sm font-medium">{tool.name}</span>
                      <button 
                         onClick={() => toggleCompare(tool)}
                         className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-full transition-colors"
                      >
                         <X className="w-3 h-3 text-gray-500" />
                      </button>
                    </div>
                  ))}
                  {comparingTools.length < COMPARE_LIMIT && (
                    <div className="text-sm text-gray-500 dark:text-gray-400 italic px-2">
                      Select {COMPARE_LIMIT - comparingTools.length} more to compare
                    </div>
                  )}
               </div>
            </div>

            <div className="flex items-center gap-2">
               {comparingTools.length > 1 ? (
                 <Button 
                    onClick={startComparison}
                    className="bg-zinc-950 hover:bg-zinc-800 text-amber-300 rounded-full px-6 dark:bg-amber-400 dark:text-zinc-950"
                 >
                    Compare Now <ArrowRight className="w-4 h-4 ml-2" />
                 </Button>
               ) : (
                 <Button 
                    variant="ghost" 
                    onClick={() => setComparingTools([])}
                    className="text-gray-500 hover:text-red-500"
                 >
                    Clear All
                 </Button>
               )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ExternalTools;
