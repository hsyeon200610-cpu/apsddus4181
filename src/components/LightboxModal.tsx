import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { PhotoItem } from '../types/portfolio';

interface LightboxModalProps {
  photos: PhotoItem[];
  currentIndex: number | null;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

export function LightboxModal({
  photos,
  currentIndex,
  onClose,
  onChangeIndex,
}: LightboxModalProps) {
  const [zoomed, setZoomed] = useState(false);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });

  const isOpen = currentIndex !== null && photos[currentIndex] !== undefined;
  const activePhoto = isOpen ? photos[currentIndex!] : null;

  useEffect(() => {
    setZoomed(false);
    setPan({ x: 0, y: 0 });
  }, [currentIndex]);

  useEffect(() => {
    if (!isOpen || currentIndex === null) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        onChangeIndex((currentIndex + 1) % photos.length);
      } else if (e.key === '+' || e.key === '=') {
        setZoomed(true);
      } else if (e.key === '-') {
        setZoomed(false);
        setPan({ x: 0, y: 0 });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, currentIndex, photos.length, onClose, onChangeIndex]);

  if (!isOpen || !activePhoto || currentIndex === null) return null;

  const goPrev = () => {
    onChangeIndex((currentIndex - 1 + photos.length) % photos.length);
  };

  const goNext = () => {
    onChangeIndex((currentIndex + 1) % photos.length);
  };

  const toggleZoom = () => {
    if (zoomed) {
      setZoomed(false);
      setPan({ x: 0, y: 0 });
    } else {
      setZoomed(true);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1B1815]/96 flex flex-col justify-between select-none lightbox-backdrop-enter"
      role="dialog"
      aria-modal="true"
      aria-label={activePhoto.title || '작품 전체 화면 보기'}
    >
      {/* Top Controls */}
      <div className="flex items-center justify-between px-6 sm:px-10 py-5 text-[#F0EEE9]">
        <div className="font-sans-en text-[11px] tracking-[0.24em] text-[#B5A38D] tabular-nums">
          {String(currentIndex + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleZoom}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[#E4DACB] hover:text-[#F0EEE9] border border-[#B5A38D]/35 hover:border-[#B5A38D] transition-colors font-sans-en text-[10px] tracking-[0.2em] uppercase cursor-pointer"
            aria-label={zoomed ? '축소' : '확대'}
          >
            {zoomed ? (
              <>
                <ZoomOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Reset</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>Zoom</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="p-2.5 text-[#E4DACB] hover:text-[#F0EEE9] transition-colors cursor-pointer"
            aria-label="전체 화면 닫기"
          >
            <X className="w-5 h-5" strokeWidth={1.4} />
          </button>
        </div>
      </div>

      {/* Center Stage */}
      <div
        className="relative flex-1 flex items-center justify-center overflow-hidden px-4 sm:px-16"
        onClick={(e) => {
          if (e.target === e.currentTarget && !zoomed) {
            onClose();
          }
        }}
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            className="absolute left-3 sm:left-8 z-20 p-3 text-[#E4DACB]/80 hover:text-[#F0EEE9] transition-colors cursor-pointer"
            aria-label="이전 사진"
          >
            <ChevronLeft className="w-7 h-7" strokeWidth={1.2} />
          </button>
        )}

        <div
          key={activePhoto.id}
          className={`lightbox-image-enter max-h-[76vh] max-w-[88vw] flex items-center justify-center ${
            zoomed ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
          }`}
          onMouseDown={(e) => {
            if (!zoomed) return;
            setDragging(true);
            setDragOrigin({ x: e.clientX - pan.x, y: e.clientY - pan.y });
          }}
          onMouseMove={(e) => {
            if (!zoomed || !dragging) return;
            setPan({ x: e.clientX - dragOrigin.x, y: e.clientY - dragOrigin.y });
          }}
          onMouseUp={() => setDragging(false)}
          onMouseLeave={() => setDragging(false)}
          onClick={() => {
            if (!dragging) toggleZoom();
          }}
        >
          <img
            src={activePhoto.url}
            alt={activePhoto.alt || activePhoto.title}
            referrerPolicy="no-referrer"
            draggable={false}
            style={{
              transform: zoomed
                ? `translate(${pan.x}px, ${pan.y}px) scale(1.85)`
                : 'translate(0px, 0px) scale(1)',
            }}
            className="max-h-[76vh] max-w-[88vw] w-auto h-auto object-contain transition-transform duration-300 ease-out"
          />
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            className="absolute right-3 sm:right-8 z-20 p-3 text-[#E4DACB]/80 hover:text-[#F0EEE9] transition-colors cursor-pointer"
            aria-label="다음 사진"
          >
            <ChevronRight className="w-7 h-7" strokeWidth={1.2} />
          </button>
        )}
      </div>

      {/* Bottom Caption */}
      <div className="px-6 sm:px-10 py-5 text-center border-t border-[#B5A38D]/20">
        {activePhoto.title && (
          <h3 className="font-display text-xl sm:text-2xl text-[#F0EEE9] tracking-wide">
            {activePhoto.title}
          </h3>
        )}
        {activePhoto.caption && (
          <p className="mt-1.5 font-serif-kr text-xs sm:text-sm text-[#E4DACB]/80 max-w-2xl mx-auto">
            {activePhoto.caption}
          </p>
        )}
      </div>
    </div>
  );
}
