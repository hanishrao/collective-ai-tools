import React, { useState } from 'react';
import { Tool } from '../../types/tools';
import { ExternalLink } from 'lucide-react';
import { withUtm } from '@/lib/outbound';
import { toolPath } from '@/lib/toolDetails';

interface CompactToolCardProps {
  tool: Tool;
  rank?: number;
  onTrackClick: (tool: Tool) => void;
}

const CompactToolCard: React.FC<CompactToolCardProps> = ({ tool, rank, onTrackClick }) => {
  const handleCardClick = () => {
    onTrackClick(tool);
  };

  // Snapshot "now" once per mount — reading Date.now() during render is impure.
  const [now] = useState(() => Date.now());

  // Safe date handling
  const daysAgo = tool.addedDate && !isNaN(new Date(tool.addedDate).getTime())
    ? Math.floor((now - new Date(tool.addedDate).getTime()) / (1000 * 60 * 60 * 24))
    : 0;
  
  const timeDisplay = daysAgo === 0 ? 'Today' : `${daysAgo}d ago`;

  const formatViews = (n?: number) => {
    if (!n) return '0';
    if (n >= 1000) return `${(n / 1000).toFixed(1)  }k`;
    return n.toString();
  };

  return (
    <a
      href={tool._id ? toolPath(tool._id) : withUtm(tool.url)}
      target={tool._id ? undefined : '_blank'}
      rel="noopener noreferrer"
      onClick={handleCardClick}
      className="group relative flex min-h-[76px] items-center gap-3 border-b border-black/8 bg-white px-3 py-3 pr-12 no-underline transition-colors last:border-b-0 hover:bg-amber-50/70 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-amber-500 dark:border-white/8 dark:bg-[#14120e] dark:hover:bg-amber-400/5 sm:gap-4 sm:px-4 sm:pr-12"
    >
      {rank ? (
        <span aria-label={`Rank ${rank}`} className={`w-8 shrink-0 text-center font-mono text-sm font-black tabular-nums ${rank <= 3 ? 'text-amber-600 dark:text-amber-300' : 'text-zinc-400 dark:text-zinc-500'}`}>
          {String(rank).padStart(2, '0')}
        </span>
      ) : (
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-950 text-amber-300 shadow-[2px_2px_0_#ffb020] dark:bg-amber-400 dark:text-zinc-950 dark:shadow-[2px_2px_0_rgb(255_255_255/0.35)]">
          <ExternalLink className="h-5 w-5" />
        </span>
      )}
      
      <div className="flex-1 min-w-0 flex flex-col justify-center">
        <h4 className="mb-0.5 truncate text-[15px] font-bold leading-tight text-zinc-950 transition-colors group-hover:text-amber-700 dark:text-zinc-50 dark:group-hover:text-amber-300">
          {tool.name}
        </h4>
        
        <p className="mb-1 line-clamp-1 text-sm text-zinc-600 dark:text-zinc-400">
          {tool.description}
        </p>

        <div className="flex items-center gap-2 font-mono text-[11px] text-zinc-500 dark:text-zinc-500">
           {tool.tags[0] && (
             <span className="rounded-[3px] bg-amber-100 px-1.5 py-0.5 font-black uppercase tracking-wider text-amber-800 dark:bg-amber-400/15 dark:text-amber-200">
               {tool.tags[0]}
             </span>
           )}
           <span>•</span>
           <span>{timeDisplay}</span>
           {tool.views !== undefined && (
             <>
               <span>•</span>
               <span>{formatViews(tool.views)} views</span>
             </>
           )}
        </div>
      </div>
      
      <div aria-hidden="true" className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 transition-colors group-hover:text-amber-700 dark:group-hover:text-amber-300">
        <ExternalLink className="h-4 w-4" />
      </div>
    </a>
  );
};

export default CompactToolCard;
