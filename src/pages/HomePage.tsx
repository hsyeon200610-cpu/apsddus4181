import { ArrowRight } from 'lucide-react';
import { ArtworkFrame } from '../components/ArtworkFrame';
import { Reveal } from '../components/Reveal';
import type { AppRoute } from '../components/Header';
import type { PhotoItem, PortfolioData, ProjectItem } from '../types/portfolio';

interface HomePageProps {
  portfolio: PortfolioData;
  onNavigate: (route: AppRoute) => void;
}

function getProjectCover(project: ProjectItem): PhotoItem | null {
  if (project.photos.length === 0) return null;
  if (project.coverPhotoId) {
    const found = project.photos.find((p) => p.id === project.coverPhotoId);
    if (found) return found;
  }
  return project.photos[0];
}

export function HomePage({ portfolio, onNavigate }: HomePageProps) {
  const heroPhoto = portfolio.heroPhoto;
  const featuredProjects = portfolio.projects;

  return (
    <div>
      {/* Hero Section */}
      <section className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-10 pb-20 lg:pt-14 lg:pb-28 min-h-[calc(100vh-74px)] flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Typographic Composition */}
          <div className="lg:col-span-5 xl:col-span-5 space-y-8 order-2 lg:order-1">
            <div className="space-y-5">
              <p className="font-sans-en text-[11px] tracking-[0.34em] uppercase text-[#817568]">
                THE ART OF SEEING
              </p>

              <h1 className="font-display text-5xl sm:text-6xl xl:text-[68px] text-[#302B27] leading-[1.04] tracking-[-0.01em] text-balance">
                Beyond <br className="hidden sm:inline" />
                <span className="italic font-normal">the Frame.</span>
              </h1>
            </div>

            <div className="w-12 h-px bg-[#B5A38D]" aria-hidden="true" />

            <p className="font-display italic text-xl sm:text-2xl text-[#817568] leading-[1.6] max-w-md">
              A collection of quiet moments,
              <br />
              timeless beauty and untold stories.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate({ page: 'works' })}
                className="group inline-flex items-center gap-3 px-6 py-3.5 border border-[#302B27]/80 text-[#302B27] hover:bg-[#302B27] hover:text-[#F0EEE9] transition-colors duration-300 font-sans-en text-[11px] tracking-[0.26em] uppercase whitespace-nowrap cursor-pointer"
              >
                <span>VIEW MY WORKS</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1"
                  strokeWidth={1.4}
                />
              </button>
            </div>
          </div>

          {/* Right Featured Portrait (Pure photo without text overlays) */}
          <div className="lg:col-span-7 xl:col-span-7 order-1 lg:order-2 flex justify-end">
            <div className="w-full max-w-[600px] lg:ml-auto">
              <ArtworkFrame
                photo={heroPhoto}
                placeholderLabel="Featured Portrait · Classical Dress Study"
                placeholderAspect="editorial"
                priority
                hoverZoom={false}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Hairline Gallery Transition Divider */}
      <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14">
        <div className="border-t border-[#B5A38D]/35" />
      </div>

      {/* Selected Works Editorial Spread */}
      <section className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-20 pb-12">
        <Reveal>
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-16 lg:mb-24">
            <div>
              <p className="font-sans-en text-[10px] tracking-[0.3em] uppercase text-[#817568]">
                Curated Monograph
              </p>
              <h2 className="mt-3 font-display text-4xl sm:text-5xl text-[#302B27] tracking-tight">
                Selected Works
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onNavigate({ page: 'works' })}
              className="self-start sm:self-auto inline-flex items-center gap-2 font-sans-en text-[11px] tracking-[0.22em] uppercase text-[#817568] hover:text-[#302B27] border-b border-[#B5A38D]/60 pb-1 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Explore All Series</span>
              <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.3} />
            </button>
          </div>
        </Reveal>

        {/* Asymmetrical Fashion-Book Composition */}
        <div className="space-y-24 lg:space-y-32">
          {/* Spread 1: Asymmetric 7 / 5 Pair */}
          {featuredProjects.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16 items-start">
              {featuredProjects[0] && (
                <Reveal className="md:col-span-7">
                  <article className="group">
                    <ArtworkFrame
                      photo={getProjectCover(featuredProjects[0])}
                      placeholderLabel={`${featuredProjects[0].number}. ${featuredProjects[0].title}`}
                      placeholderAspect="editorial"
                      onClick={() =>
                        onNavigate({ page: 'project', projectId: featuredProjects[0].id })
                      }
                    />
                    <div className="mt-5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                      <div>
                        <p className="font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568]">
                          {featuredProjects[0].number} · {featuredProjects[0].category}
                        </p>
                        <h3 className="mt-1.5 font-display text-3xl text-[#302B27]">
                          <button
                            type="button"
                            onClick={() =>
                              onNavigate({ page: 'project', projectId: featuredProjects[0].id })
                            }
                            className="hover:text-[#817568] transition-colors cursor-pointer text-left"
                          >
                            {featuredProjects[0].title}
                          </button>
                        </h3>
                      </div>
                      <span className="font-sans-en text-[11px] tracking-[0.18em] text-[#817568] tabular-nums">
                        {featuredProjects[0].year}
                      </span>
                    </div>
                    <p className="mt-2.5 font-serif-kr text-sm text-[#817568] leading-relaxed max-w-xl">
                      {featuredProjects[0].description}
                    </p>
                  </article>
                </Reveal>
              )}

              {featuredProjects[1] && (
                <Reveal className="md:col-span-5 md:mt-28" delayMs={120}>
                  <article className="group">
                    <ArtworkFrame
                      photo={getProjectCover(featuredProjects[1])}
                      placeholderLabel={`${featuredProjects[1].number}. ${featuredProjects[1].title}`}
                      placeholderAspect="portrait"
                      onClick={() =>
                        onNavigate({ page: 'project', projectId: featuredProjects[1].id })
                      }
                    />
                    <div className="mt-5">
                      <p className="font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568]">
                        {featuredProjects[1].number} · {featuredProjects[1].category}
                      </p>
                      <h3 className="mt-1.5 font-display text-3xl text-[#302B27]">
                        <button
                          type="button"
                          onClick={() =>
                            onNavigate({ page: 'project', projectId: featuredProjects[1].id })
                          }
                          className="hover:text-[#817568] transition-colors cursor-pointer text-left"
                        >
                          {featuredProjects[1].title}
                        </button>
                      </h3>
                      <p className="mt-2.5 font-serif-kr text-sm text-[#817568] leading-relaxed">
                        {featuredProjects[1].description}
                      </p>
                    </div>
                  </article>
                </Reveal>
              )}
            </div>
          )}

          {/* Spread 2: Offset Centerpiece + Any Additional Series */}
          {featuredProjects.slice(2).map((project, idx) => {
            const isEven = idx % 2 === 0;
            return (
              <Reveal key={project.id}>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-10 lg:gap-16 items-center">
                  <div
                    className={
                      isEven
                        ? 'md:col-span-7 md:col-start-2'
                        : 'md:col-span-6 md:col-start-6'
                    }
                  >
                    <ArtworkFrame
                      photo={getProjectCover(project)}
                      placeholderLabel={`${project.number}. ${project.title}`}
                      placeholderAspect={isEven ? 'landscape' : 'editorial'}
                      onClick={() => onNavigate({ page: 'project', projectId: project.id })}
                    />
                  </div>
                  <div
                    className={
                      isEven
                        ? 'md:col-span-4 md:col-start-9'
                        : 'md:col-span-4 md:col-start-1 md:row-start-1'
                    }
                  >
                    <p className="font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#817568]">
                      {project.number} · {project.category}
                    </p>
                    <h3 className="mt-2 font-display text-3xl sm:text-4xl text-[#302B27]">
                      <button
                        type="button"
                        onClick={() => onNavigate({ page: 'project', projectId: project.id })}
                        className="hover:text-[#817568] transition-colors cursor-pointer text-left"
                      >
                        {project.title}
                      </button>
                    </h3>
                    <div className="w-8 h-px bg-[#B5A38D] my-5" aria-hidden="true" />
                    <p className="font-serif-kr text-sm text-[#817568] leading-[1.85]">
                      {project.description}
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'project', projectId: project.id })}
                      className="mt-6 inline-flex items-center gap-2 font-sans-en text-[10px] tracking-[0.24em] uppercase text-[#302B27] border-b border-[#B5A38D] pb-1 hover:text-[#817568] transition-colors cursor-pointer"
                    >
                      <span>View Exhibition</span>
                      <ArrowRight className="w-3 h-3" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </Reveal>
            );
          })}
        </div>
      </section>
    </div>
  );
}
