import { useState } from 'react';
import type { PhotoItem } from '../types/portfolio';

interface ArtworkFrameProps {
  photo?: PhotoItem | null;
  placeholderLabel: string;
  placeholderAspect?: 'portrait' | 'landscape' | 'editorial';
  priority?: boolean;
  hoverZoom?: boolean;
  onClick?: () => void;
  className?: string;
}

export function ArtworkFrame({
  photo,
  placeholderLabel,
  placeholderAspect = 'portrait',
  priority = false,
  hoverZoom = true,
  onClick,
  className = '',
}: ArtworkFrameProps) {
  const [loadFailed, setLoadFailed] = useState(false);

  const aspectClass =
    placeholderAspect === 'landscape'
      ? 'aspect-[3/2]'
      : placeholderAspect === 'editorial'
      ? 'aspect-[4/5]'
      : 'aspect-[3/4]';

  if (!photo || loadFailed) {
    const content = (
      <div
        className={`relative w-full ${aspectClass} bg-[#E4DACB]/65 border border-[#B5A38D]/45 flex flex-col items-center justify-center px-8 py-12 text-center select-none overflow-hidden transition-colors duration-500 ${
          onClick ? 'group-hover:border-[#B5A38D]' : ''
        }`}
      >
        <div className="w-px h-10 bg-[#B5A38D]/55 mb-5" aria-hidden="true" />
        <p className="font-display italic text-lg sm:text-xl text-[#302B27]/85 tracking-wide">
          {placeholderLabel}
        </p>
        <p className="mt-2 font-sans-en text-[10px] tracking-[0.26em] uppercase text-[#817568]">
          Archival Plate
        </p>
        <div className="w-px h-10 bg-[#B5A38D]/55 mt-5" aria-hidden="true" />
      </div>
    );

    if (onClick) {
      return (
        <button
          type="button"
          onClick={onClick}
          className={`group block w-full text-left cursor-pointer ${className}`}
          aria-label={placeholderLabel}
        >
          {content}
        </button>
      );
    }
    return <div className={className}>{content}</div>;
  }

  // Render uploaded photograph preserving its exact original aspect ratio, zero cropping, zero filters
  const imageNode = (
    <div className="relative w-full overflow-hidden bg-[#E4DACB]/35">
      <img
        src={photo.url}
        alt={photo.alt || photo.title || placeholderLabel}
        width={photo.width}
        height={photo.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setLoadFailed(true)}
        className={`block w-full h-auto transition-transform duration-700 ease-out ${
          hoverZoom ? 'group-hover:scale-[1.02]' : ''
        }`}
      />
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`group block w-full text-left cursor-pointer ${className}`}
        aria-label={photo.alt || photo.title || placeholderLabel}
      >
        {imageNode}
      </button>
    );
  }

  return <div className={`group ${className}`}>{imageNode}</div>;
}
