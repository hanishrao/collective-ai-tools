/**
 * @license
 * MIT
 * Collective AI Tools (https://collectiveai.tools)
 */

import React, { useState, useEffect } from 'react';
import { ChevronUpIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BackToTopProps {
  showAfter?: number;
  className?: string;
}

const BackToTop: React.FC<BackToTopProps> = ({ 
  showAfter = 300, 
  className 
}) => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const toggleVisibility = () => {
      if (window.pageYOffset > showAfter) {
        setIsVisible(true);
      } else {
        setIsVisible(false);
      }
    };

    window.addEventListener('scroll', toggleVisibility);

    return () => {
      window.removeEventListener('scroll', toggleVisibility);
    };
  }, [showAfter]);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  if (!isVisible) {
    return null;
  }

  return (
    <button
      onClick={scrollToTop}
      className={cn(
        "fixed bottom-[calc(1.25rem+env(safe-area-inset-bottom))] right-5 z-50 sm:bottom-8 sm:right-8",
        "h-12 w-12 rounded-md p-1",
        "bg-zinc-950 text-amber-300 dark:bg-amber-400 dark:text-zinc-950",
        "shadow-[3px_3px_0_#ffb020] dark:shadow-[3px_3px_0_rgb(255_255_255/0.35)]",
        "transition-transform duration-200 ease-in-out motion-reduce:transition-none",
        "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2",
        "hover:-translate-y-0.5",
        className
      )}
      aria-label="Back to top"
      title="Back to top"
    >
      <img src="/mascot/head.webp" alt="" width={40} height={40} loading="lazy" className="mx-auto h-10 w-10 object-contain" />
      <ChevronUpIcon className="absolute -right-1 -top-1 h-4 w-4 rounded-full bg-amber-400 text-zinc-950" aria-hidden="true" />
    </button>
  );
};

export default BackToTop;