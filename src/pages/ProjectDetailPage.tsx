import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ArtworkFrame } from '../components/ArtworkFrame';
import { LightboxModal } from '../components/LightboxModal';
import { Reveal } from '../components/Reveal';
import type { AppRoute } from '../components/Header';
import type { PhotoItem, ProjectItem } from '../types/portfolio';

interface ProjectDetailPageProps {
  projects: ProjectItem[];
  projectId: string;
  onNavigate: (route: AppRoute) => void;
}

export function ProjectDetailPage({
  projects,
  projectId,
  onNavigate,
}: ProjectDetailPageProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const projectIndex = projects.findIndex((p) => p.id === projectId);
  const project = projectIndex >= 0 ? projects[projectIndex] : projects[0];

  const prevProject =
    projects.length > 1
      ? projects[(projectIndex - 1 + projects.length) % projects.length]
      : null;
  const nextProject =
    projects.length > 1 ? projects[(projectIndex + 1) % projects.length] : null;

  const { leadPhoto, leadIndex, remainingPhotos } = useMemo(() => {
    if (!project || project.photos.length === 0) {
      return {
        leadPhoto: null as PhotoItem | null,
        leadIndex: 0,
        remainingPhotos: [] as Array<{ photo: PhotoItem; index: number }>,
      };
    }
    let coverIdx = 0;
    if (project.coverPhotoId) {
      const idx = project.photos.findIndex((p) => p.id === project.coverPhotoId);
      if (idx >= 0) coverIdx = idx;
    }
    const lead = project.photos[coverIdx];
    const rest = project.photos
      .map((photo, index) => ({ photo, index }))
      .filter((entry) => entry.index !== coverIdx);

    return {
      leadPhoto: lead,
      leadIndex: coverIdx,
      remainingPhotos: rest,
    };
  }, [project]);

  if (!project) {
    return (
      <div className="max-w-[1360px] mx-auto px-6 sm:px-10 py-24 text-center">
        <p className="font-display text-3xl text-[#302B27]">전시를 찾을 수 없습니다.</p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'works' })}
          className="mt-6 px-6 py-3 border border-[#302B27] font-sans-en text-[11px] tracking-[0.22em] uppercase cursor-pointer"
        >
          Back to The Gallery
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-10 pb-16">
      {/* Return to Gallery */}
      <div className="mb-12">
        <button
          type="button"
          onClick={() => onNavigate({ page: 'works' })}
          className="inline-flex items-center gap-2 font-sans-en text-[11px] tracking-[0.22em] uppercase text-[#817568] hover:text-[#302B27] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.4} />
          <span>Back to The Gallery</span>
        </button>
      </div>

      {/* Exhibition Title & Curatorial Essay */}
      <header className="grid grid-cols-1 lg:grid-cols-12 gap-10 pb-16 border-b border-[#B5A38D]/35">
        <div className="lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5 font-sans-en text-[10px] tracking-[0.25em] uppercase text-[#817568]">
            <span className="tabular-nums">Exhibition {project.number}</span>
            <span aria-hidden="true">·</span>
            <span>{project.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{project.year}</span>
          </div>
          <h1 className="mt-4 font-display text-5xl sm:text-6xl xl:text-[64px] text-[#302B27] leading-[1.06] text-balance">
            {project.title}
          </h1>
        </div>

        <div className="lg:col-span-6 lg:pl-8 flex flex-col justify-end">
          <p className="font-sans-en text-[10px] tracking-[0.26em] uppercase text-[#817568] mb-3">
            Curatorial Note
          </p>
          <p className="font-serif-kr text-[15px] sm:text-base text-[#302B27]/90 leading-[1.95] max-w-xl">
            {project.description}
          </p>
        </div>
      </header>

      {/* Lead Photograph */}
      <section className="mt-16 lg:mt-20">
        <Reveal>
          <div className="max-w-4xl mx-auto">
            <ArtworkFrame
              photo={leadPhoto}
              placeholderLabel={`${project.title} — Plate I`}
              placeholderAspect="editorial"
              priority
              onClick={leadPhoto ? () => setLightboxIndex(leadIndex) : undefined}
            />
            {leadPhoto && (
              <div className="mt-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-2xl text-[#302B27]">
                    {leadPhoto.title || `${project.title} I`}
                  </h2>
                  {leadPhoto.caption && (
                    <p className="mt-1 font-serif-kr text-sm text-[#817568]">
                      {leadPhoto.caption}
                    </p>
                  )}
                </div>
                <span className="font-sans-en text-[10px] tracking-[0.22em] uppercase text-[#817568] tabular-nums">
                  Plate 01
                </span>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      {/* Mixed Portrait & Landscape Photo-Book Spread */}
      <section className="mt-20 lg:mt-28">
        {project.photos.length === 0 ? (
          <div className="space-y-16">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
              <div className="md:col-span-5 md:col-start-2">
                <ArtworkFrame
                  placeholderLabel={`${project.title} — Plate II`}
                  placeholderAspect="portrait"
                />
              </div>
              <div className="md:col-span-5 md:mt-20">
                <ArtworkFrame
                  placeholderLabel={`${project.title} — Plate III`}
                  placeholderAspect="landscape"
                />
              </div>
            </div>
            <p className="text-center font-serif-kr text-xs text-[#817568]">
              오른쪽 상단 Admin 메뉴에서 고해상도 원본 사진을 업로드하여 전시를 구성할 수 있습니다.
            </p>
          </div>
        ) : (
          <div className="space-y-20 lg:space-y-28">
            {remainingPhotos.map((entry, idx) => {
              const { photo, index } = entry;
              const isLandscape = photo.width >= photo.height;
              const alignRight = idx % 2 === 1;
              const plateNumber = String(idx + 2).padStart(2, '0');

              // Alternate natural book-spread layouts based on original aspect orientation
              const columnClass = isLandscape
                ? alignRight
                  ? 'md:col-span-9 md:col-start-4'
                  : 'md:col-span-9 md:col-start-1'
                : alignRight
                ? 'md:col-span-6 md:col-start-6'
                : 'md:col-span-6 md:col-start-2';

              return (
                <Reveal key={photo.id}>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-end">
                    <figure className={columnClass}>
                      <ArtworkFrame
                        photo={photo}
                        placeholderLabel={photo.title}
                        onClick={() => setLightboxIndex(index)}
                      />
                      <figcaption className="mt-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-t border-[#B5A38D]/25 pt-3">
                        <div>
                          {photo.title && (
                            <h3 className="font-display text-2xl text-[#302B27]">
                              {photo.title}
                            </h3>
                          )}
                          {photo.caption && (
                            <p className="mt-1 font-serif-kr text-sm text-[#817568] leading-relaxed">
                              {photo.caption}
                            </p>
                          )}
                        </div>
                        <span className="font-sans-en text-[10px] tracking-[0.22em] uppercase text-[#817568] tabular-nums shrink-0">
                          Plate {plateNumber}
                        </span>
                      </figcaption>
                    </figure>
                  </div>
                </Reveal>
              );
            })}
          </div>
        )}
      </section>

      {/* Previous / Gallery / Next Exhibition Navigation */}
      <nav
        aria-label="Exhibition Navigation"
        className="mt-28 pt-12 border-t border-[#B5A38D]/40 grid grid-cols-1 sm:grid-cols-3 gap-6 items-center"
      >
        <div className="text-left">
          {prevProject && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'project', projectId: prevProject.id })}
              className="group inline-flex flex-col items-start text-left cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 font-sans-en text-[10px] tracking-[0.22em] uppercase text-[#817568] group-hover:text-[#302B27] transition-colors">
                <ArrowLeft className="w-3 h-3" strokeWidth={1.5} />
                <span>Previous Project</span>
              </span>
              <span className="mt-1.5 font-display text-xl sm:text-2xl text-[#302B27] group-hover:text-[#817568] transition-colors">
                {prevProject.number}. {prevProject.title}
              </span>
            </button>
          )}
        </div>

        <div className="sm:text-center">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'works' })}
            className="px-5 py-2.5 border border-[#B5A38D]/60 hover:border-[#302B27] font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#302B27] transition-colors cursor-pointer whitespace-nowrap"
          >
            All Works
          </button>
        </div>

        <div className="sm:text-right flex sm:justify-end">
          {nextProject && (
            <button
              type="button"
              onClick={() => onNavigate({ page: 'project', projectId: nextProject.id })}
              className="group inline-flex flex-col sm:items-end text-left sm:text-right cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 font-sans-en text-[10px] tracking-[0.22em] uppercase text-[#817568] group-hover:text-[#302B27] transition-colors">
                <span>Next Project</span>
                <ArrowRight className="w-3 h-3" strokeWidth={1.5} />
              </span>
              <span className="mt-1.5 font-display text-xl sm:text-2xl text-[#302B27] group-hover:text-[#817568] transition-colors">
                {nextProject.number}. {nextProject.title}
              </span>
            </button>
          )}
        </div>
      </nav>

      {/* Fullscreen Lightbox */}
      <LightboxModal
        photos={project.photos}
        currentIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
