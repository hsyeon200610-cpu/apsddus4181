import { useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ArtworkFrame } from '../components/ArtworkFrame';
import { Reveal } from '../components/Reveal';
import type { AppRoute } from '../components/Header';
import type { PhotoItem, ProjectItem } from '../types/portfolio';

interface WorksPageProps {
  projects: ProjectItem[];
  onNavigate: (route: AppRoute) => void;
}

function getCoverPhoto(project: ProjectItem): PhotoItem | null {
  if (project.photos.length === 0) return null;
  if (project.coverPhotoId) {
    const match = project.photos.find((p) => p.id === project.coverPhotoId);
    if (match) return match;
  }
  return project.photos[0];
}

export function WorksPage({ projects, onNavigate }: WorksPageProps) {
  const [activeCategory, setActiveCategory] = useState<string>('ALL');
  const listRef = useRef<HTMLDivElement | null>(null);
  const categoryAnimRef = useRef<Animation | null>(null);
  const categoryTokenRef = useRef<number>(0);

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      if (p.category.trim()) set.add(p.category.trim());
    }
    return ['ALL', ...Array.from(set)];
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'ALL') return projects;
    return projects.filter((p) => p.category.trim() === activeCategory);
  }, [projects, activeCategory]);

  const handleCategoryChange = (cat: string) => {
    if (cat === activeCategory) return;
    const token = ++categoryTokenRef.current;
    const el = listRef.current;
    if (!el || typeof el.animate !== 'function') {
      setActiveCategory(cat);
      return;
    }

    categoryAnimRef.current?.cancel();
    const fadeOut = el.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 240,
      easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      fill: 'forwards',
    });
    categoryAnimRef.current = fadeOut;

    fadeOut.onfinish = () => {
      if (categoryTokenRef.current !== token) return;
      setActiveCategory(cat);
      requestAnimationFrame(() => {
        if (categoryTokenRef.current !== token || !listRef.current) {
          fadeOut.cancel();
          return;
        }
        const fadeIn = listRef.current.animate(
          [
            { opacity: 0, transform: 'translate3d(0, 8px, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          {
            duration: 480,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }
        );
        fadeOut.cancel();
        categoryAnimRef.current = fadeIn;
      });
    };
  };

  return (
    <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-14 pb-16">
      {/* Gallery Header */}
      <header className="max-w-3xl pb-12 border-b border-[#B5A38D]/35">
        <p className="font-sans-en text-[10px] tracking-[0.3em] uppercase text-[#817568]">
          Exhibitions & Series
        </p>
        <h1 className="mt-3 font-display text-5xl sm:text-6xl text-[#302B27] tracking-tight">
          The Gallery
        </h1>
        <p className="mt-4 font-display italic text-xl sm:text-2xl text-[#817568] leading-relaxed">
          A collection of stories told through light, form and emotion.
        </p>
      </header>

      {/* Interactive Category Filter */}
      {categories.length > 2 && (
        <div
          className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3"
          role="tablist"
          aria-label="작품 분류 필터"
        >
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleCategoryChange(cat)}
                className={`pb-1 font-sans-en text-[11px] tracking-[0.2em] uppercase transition-colors border-b whitespace-nowrap cursor-pointer ${
                  active
                    ? 'text-[#302B27] border-[#B5A38D]'
                    : 'text-[#817568] border-transparent hover:text-[#302B27]'
                }`}
              >
                {cat === 'ALL' ? 'All Works' : cat}
              </button>
            );
          })}
        </div>
      )}

      {/* Curated Exhibition Series */}
      <div
        ref={listRef}
        className="mt-16 lg:mt-20 space-y-24 lg:space-y-32"
      >
        {filteredProjects.length === 0 ? (
          <div className="py-20 text-center border border-[#B5A38D]/35 bg-[#E4DACB]/25">
            <p className="font-display italic text-2xl text-[#817568]">
              선택한 분류에 해당하는 전시 프로젝트가 없습니다.
            </p>
          </div>
        ) : (
          filteredProjects.map((project, index) => {
            const cover = getCoverPhoto(project);
            const reverseLayout = index % 2 === 1;
            const articleContent = (
              <article className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
                  <div
                    className={`lg:col-span-7 ${
                      reverseLayout ? 'lg:order-2' : 'lg:order-1'
                    }`}
                  >
                    <ArtworkFrame
                      photo={cover}
                      placeholderLabel={`${project.number}. ${project.title}`}
                      placeholderAspect={index === 2 ? 'landscape' : 'editorial'}
                      onClick={() => onNavigate({ page: 'project', projectId: project.id })}
                    />
                  </div>

                  <div
                    className={`lg:col-span-5 space-y-5 ${
                      reverseLayout ? 'lg:order-1 lg:pr-6' : 'lg:order-2 lg:pl-6'
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2.5 font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568]">
                      <span className="tabular-nums">{project.number}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{project.year}</span>
                    </div>

                    <h2 className="font-display text-4xl sm:text-5xl text-[#302B27] leading-tight">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'project', projectId: project.id })
                        }
                        className="text-left hover:text-[#817568] transition-colors cursor-pointer"
                      >
                        {project.title}
                      </button>
                    </h2>

                    <div className="w-10 h-px bg-[#B5A38D]" aria-hidden="true" />

                    <p className="font-serif-kr text-[15px] text-[#302B27]/85 leading-[1.9]">
                      {project.description}
                    </p>

                    <div className="pt-2 flex items-center justify-between gap-4 border-t border-[#B5A38D]/25">
                      <span className="font-sans-en text-[11px] tracking-[0.16em] text-[#817568] tabular-nums">
                        {project.photos.length > 0
                          ? `${project.photos.length} Photographs`
                          : 'Archive Plates'}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'project', projectId: project.id })
                        }
                        className="group inline-flex items-center gap-2 py-2 font-sans-en text-[11px] tracking-[0.22em] uppercase text-[#302B27] hover:text-[#817568] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Open Exhibition</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1"
                          strokeWidth={1.4}
                        />
                      </button>
                    </div>
                  </div>
              </article>
            );

            return index === 0 ? (
              <div key={project.id}>{articleContent}</div>
            ) : (
              <Reveal key={project.id}>{articleContent}</Reveal>
            );
          })
        )}
      </div>
    </div>
  );
}
