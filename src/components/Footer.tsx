import type { ContactData } from '../types/portfolio';
import type { AppRoute } from './Header';

interface FooterProps {
  contact: ContactData;
  onNavigate: (route: AppRoute) => void;
}

export function Footer({ contact, onNavigate }: FooterProps) {
  const emailHref = contact.email.trim() ? `mailto:${contact.email.trim()}` : null;
  const instagramHref = contact.instagramUrl.trim()
    ? contact.instagramUrl.trim()
    : contact.instagramHandle.trim()
    ? `https://instagram.com/${contact.instagramHandle.replace(/^@/, '').trim()}`
    : null;

  return (
    <footer className="mt-28 border-t border-[#B5A38D]/35 bg-[#F0EEE9]">
      <div className="max-w-[1360px] mx-auto px-6 sm:px-10 lg:px-14 py-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div>
            <p className="font-sans-en text-[11px] tracking-[0.28em] text-[#302B27]">
              HAN SEUNGYEON PHOTOGRAPHY
            </p>
            <p className="mt-3 font-sans-en text-[11px] tracking-[0.12em] text-[#817568]">
              © 2026 HAN SEUNGYEON. All Rights Reserved.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 font-sans-en text-[11px] tracking-[0.2em] uppercase text-[#817568]">
            {emailHref ? (
              <a
                href={emailHref}
                className="hover:text-[#302B27] transition-colors border-b border-transparent hover:border-[#B5A38D] pb-0.5"
              >
                Email
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'contact' })}
                className="hover:text-[#302B27] transition-colors border-b border-transparent hover:border-[#B5A38D] pb-0.5 cursor-pointer"
              >
                Email
              </button>
            )}

            <span aria-hidden="true" className="text-[#B5A38D]">
              ·
            </span>

            {instagramHref ? (
              <a
                href={instagramHref}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-[#302B27] transition-colors border-b border-transparent hover:border-[#B5A38D] pb-0.5"
              >
                Instagram
              </a>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate({ page: 'contact' })}
                className="hover:text-[#302B27] transition-colors border-b border-transparent hover:border-[#B5A38D] pb-0.5 cursor-pointer"
              >
                Instagram
              </button>
            )}
          </div>
        </div>
      </div>
    </footer>
  );
}
