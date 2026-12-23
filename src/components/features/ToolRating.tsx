import { memo, useState, useCallback } from 'react';
import { Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isFeatureEnabled } from '@/lib/featureFlags';
import { captureEvent } from '@/lib/analytics';

interface ToolRatingProps {
  toolId: string;
  initialRating?: number;
  onRatingChange?: (rating: number) => void;
  className?: string;
}

const ToolRating = memo<ToolRatingProps>(({ 
  toolId, 
  initialRating = 0, 
  onRatingChange,
  className 
}) => {
  const [rating, setRating] = useState(initialRating);
  const [hoveredRating, setHoveredRating] = useState(0);

  const handleRatingClick = useCallback((newRating: number) => {
    setRating(newRating);
    onRatingChange?.(newRating);

    // Track rating event — feeds tool quality signal for curation
    captureEvent('tool_rating', { toolId, rating: newRating });
  }, [toolId, onRatingChange]);

  const handleMouseEnter = useCallback((newRating: number) => {
    setHoveredRating(newRating);
  }, []);

  const handleMouseLeave = useCallback(() => {
    setHoveredRating(0);
  }, []);

  // Hooks must run unconditionally — gate rendering only after all hook calls.
  if (!isFeatureEnabled('TOOL_RATINGS')) {
    return null;
  }

  return (
    <div className={cn('flex items-center gap-1', className)}>
      {[1, 2, 3, 4, 5].map((starRating) => (
        <button
          key={starRating}
          type="button"
          className="rounded p-0.5 focus:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500"
          aria-pressed={rating === starRating}
          onClick={() => handleRatingClick(starRating)}
          onMouseEnter={() => handleMouseEnter(starRating)}
          onMouseLeave={handleMouseLeave}
          aria-label={`Rate ${starRating} star${starRating > 1 ? 's' : ''}`}
        >
          <Star
            className={cn(
              'w-4 h-4 transition-colors',
              starRating <= (hoveredRating || rating)
                ? 'fill-amber-400 text-amber-500'
                : 'text-zinc-300 hover:text-amber-400 dark:text-zinc-600 dark:hover:text-amber-300'
            )}
          />
        </button>
      ))}
      <span className="ml-2 font-mono text-xs font-semibold text-zinc-500 dark:text-zinc-400">
        {rating > 0 ? `${rating}/5` : 'Rate this tool'}
      </span>
    </div>
  );
});

ToolRating.displayName = 'ToolRating';

export default ToolRating;
