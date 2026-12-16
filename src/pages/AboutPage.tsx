import { ArtworkFrame } from '../components/ArtworkFrame';
import { Reveal } from '../components/Reveal';
import type { AboutData } from '../types/portfolio';

interface AboutPageProps {
  about: AboutData;
}

export function AboutPage({ about }: AboutPageProps) {
  return (
    <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 pt-14 pb-16">
      {/* Magazine Interview Header */}
      <header className="pb-12 border-b border-[#B5A38D]/35">
        <p className="font-sans-en text-[10px] tracking-[0.3em] uppercase text-[#817568]">
          Artist Profile & Interview
        </p>
        <h1 className="mt-3 font-display text-5xl sm:text-6xl xl:text-[64px] text-[#302B27] leading-[1.05] text-balance">
          Behind <span className="italic font-normal">the Lens.</span>
        </h1>
      </header>

      {/* Split Editorial Spread: Portrait + Artist Statement */}
      <section className="mt-16 lg:mt-20 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
        <div className="lg:col-span-5">
          <ArtworkFrame
            photo={about.portraitPhoto}
            placeholderLabel="Artist Portrait · Han Seungyeon"
            placeholderAspect="portrait"
            priority
            hoverZoom={false}
          />
          <div className="mt-4 flex items-center justify-between text-[#817568] font-sans-en text-[10px] tracking-[0.22em] uppercase">
            <span>Han Seungyeon</span>
            <span>Seoul</span>
          </div>
        </div>

        <div className="lg:col-span-7 lg:pl-8 space-y-8">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl text-[#302B27] tracking-wide">
              HAN SEUNGYEON
            </h2>
            <p className="mt-2 font-sans-en text-[11px] tracking-[0.26em] uppercase text-[#817568]">
              Photographer & Visual Creator
            </p>
          </div>

          <div className="w-12 h-px bg-[#B5A38D]" aria-hidden="true" />

          <div className="space-y-6 max-w-2xl">
            {about.statementParagraphs.map((paragraph, idx) => (
              <p
                key={idx}
                className="font-serif-kr text-base sm:text-[17px] text-[#302B27]/90 leading-[2.05]"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Curriculum Vitae & Disciplines */}
      <section className="mt-24 lg:mt-32 pt-16 border-t border-[#B5A38D]/35">
        <Reveal>
          <div className="mb-14">
            <p className="font-sans-en text-[10px] tracking-[0.3em] uppercase text-[#817568]">
              Background & Craft
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-4xl text-[#302B27]">
              Curriculum & Capabilities
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-14">
          {about.sections.map((section, idx) => (
            <Reveal key={section.id} delayMs={(idx % 2) * 80}>
              <div className="pt-6 border-t border-[#B5A38D]/35">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-serif-kr text-lg font-medium text-[#302B27]">
                    {section.titleKo}
                  </h3>
                  <span className="font-sans-en text-[10px] tracking-[0.22em] uppercase text-[#817568]">
                    {section.titleEn}
                  </span>
                </div>

                {section.items.length > 0 ? (
                  <ul className="mt-5 space-y-3">
                    {section.items.map((item, itemIdx) => (
                      <li
                        key={itemIdx}
                        className="font-serif-kr text-sm text-[#302B27]/85 leading-[1.85]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-5 font-serif-kr text-sm text-[#817568]/80 italic">
                    등록된 이력이 아직 없습니다. 관리자 페이지에서 자유롭게 작성할 수 있습니다.
                  </p>
                )}
              </div>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  );
}
