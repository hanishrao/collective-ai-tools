import React from 'react';

/** Calm cat loading: eyes blink/look + tail wag only. No giggle, no shake. */
export const CatLoading: React.FC<{ label?: string; size?: number }> = ({
  label = 'Loading…',
  size = 140,
}) => (
  <div className="flex flex-col items-center justify-center gap-3" role="status" aria-label={label}>
    <div className="cat-loading" style={{ width: size, height: size }} aria-hidden="true">
      <img src="/mascot/poster.webp" alt="" width={size} height={size} />
      <span className="cat-loading-eyes" />
      <span className="cat-loading-look" />
      <span className="cat-loading-tail" />
    </div>
    <p className="pixel-label text-[11px] font-black text-amber-700 dark:text-amber-300">{label}</p>
    <span className="cat-loading-dots" aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  </div>
);

export default CatLoading;
