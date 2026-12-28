import { ArrowUp, ArrowUpRight, Instagram, Linkedin, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { extractInstagramHandle } from '../../lib/contactLinks';
import { prefetchRoute } from '../../lib/routePrefetch';
import { BrandCrestImg } from '../ui/BrandCrestImg';

export function SiteFooter() {
  const { settings } = useSiteContent();
  const igHandle = extractInstagramHandle(settings.socialLinks.instagram);
  const hasLinkedin = Boolean(settings.socialLinks.linkedin?.trim());

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="band-morph-footer border-t border-white/10 text-white">
      <div className="page-container py-10 md:py-12">
        {/* Top brand & primary action row */}
        <div className="flex flex-col justify-between gap-6 pb-8 md:flex-row md:items-center md:pb-10">
          <div className="flex items-center gap-3.5">
            <Link
              to="/"
              title="Ganesha Model United Nations Club ITB"
              className="brand-shine-dark h-[56px] w-[56px] shrink-0"
            >
              <BrandCrestImg
                alt="GMUNC ITB Crest"
                size="sm"
                className="h-[48px] w-[48px] object-contain brightness-0 invert"
              />
            </Link>
            <div>
              <strong className="block font-serif text-[21px] leading-tight font-medium text-white md:text-[24px]">
                Ganesha Model United Nations Club ITB
              </strong>
              <p className="mt-1 mb-0 text-[13px] leading-snug text-cream/70">
                Official Model United Nations and diplomacy club at ITB
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/contact"
              onMouseEnter={() => prefetchRoute('/contact')}
              onFocus={() => prefetchRoute('/contact')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-[6px] bg-cream px-4 py-2.5 text-[13px] font-semibold text-navy transition-colors hover:bg-white"
            >
              Partner or reach out
            </Link>
            <a
              href={settings.socialLinks.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex min-h-[44px] items-center gap-2 rounded-[6px] border border-white/20 px-4 py-2.5 text-[13px] font-medium text-cream/90 transition-colors hover:border-white/40 hover:bg-white/8 hover:text-white"
            >
              <Instagram className="h-4 w-4 stroke-[1.5] text-cream/75 group-hover:text-white" />
              <span>@{igHandle}</span>
              <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5] text-cream/65 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
            </a>
          </div>
        </div>

        {/* Main architectural link & secretariat grid */}
        <div className="grid grid-cols-1 gap-8 border-t border-white/12 py-8 md:grid-cols-12 md:gap-8">
          <div className="flex flex-col justify-between gap-5 md:col-span-5">
            <div>
              <p className="mt-0 mb-2 text-xs font-medium text-cream/55">Secretariat</p>
              <p className="m-0 max-w-[38ch] text-sm leading-relaxed text-cream/85">
                {settings.secretariatLabel}
              </p>
              <p className="mt-1 mb-0 max-w-[38ch] text-[13px] leading-relaxed text-cream/65">
                {settings.locationAddress}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={`mailto:${settings.contactEmail}`}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-[6px] border border-white/15 bg-white/5 px-3 py-1.5 text-[13px] text-cream/85 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
              >
                <Mail className="h-4 w-4 stroke-[1.5] text-cream/70" />
                <span>{settings.contactEmail}</span>
              </a>
              {hasLinkedin && (
                <a
                  href={settings.socialLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="GMUNC ITB on LinkedIn"
                  className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[6px] border border-white/15 bg-white/5 text-cream/80 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
                >
                  <Linkedin className="h-4 w-4 stroke-[1.5]" />
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 md:col-span-7 md:gap-8">
            <div>
              <p className="mt-0 mb-3 text-xs font-medium text-cream/55">Navigation</p>
              <nav aria-label="Footer navigation" className="flex flex-col">
                <Link
                  className="py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                  to="/about"
                  onMouseEnter={() => prefetchRoute('/about')}
                  onFocus={() => prefetchRoute('/about')}
                >
                  About
                </Link>
                <Link
                  className="py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                  to="/awards"
                  onMouseEnter={() => prefetchRoute('/awards')}
                  onFocus={() => prefetchRoute('/awards')}
                >
                  Awards
                </Link>
                <Link
                  className="py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                  to="/about#faq"
                  onMouseEnter={() => prefetchRoute('/about')}
                  onFocus={() => prefetchRoute('/about')}
                >
                  FAQ
                </Link>
                <Link
                  className="py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                  to="/letters"
                  onMouseEnter={() => prefetchRoute('/letters')}
                  onFocus={() => prefetchRoute('/letters')}
                >
                  Letter Request
                </Link>
              </nav>
            </div>

            <div>
              <p className="mt-0 mb-3 text-xs font-medium text-cream/55">Outreach</p>
              <div className="flex flex-col">
                <Link
                  className="py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                  to="/contact"
                  onMouseEnter={() => prefetchRoute('/contact')}
                  onFocus={() => prefetchRoute('/contact')}
                >
                  Contact &amp; Partnerships
                </Link>
                <a
                  className="group inline-flex items-center gap-1 py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                  href={settings.socialLinks.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Instagram</span>
                  <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5] text-cream/55 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                </a>
                {hasLinkedin && (
                  <a
                    className="group inline-flex items-center gap-1 py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                    href={settings.socialLinks.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span>LinkedIn</span>
                    <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5] text-cream/55 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                  </a>
                )}
              </div>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="mt-0 mb-3 text-xs font-medium text-cream/55">Governance &amp; Oversight</p>
              <div className="flex flex-col">
                <a
                  href="https://km.itb.ac.id/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                >
                  <span>KM ITB</span>
                  <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5] text-cream/55 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                </a>
                <a
                  href="https://kemahasiswaan.itb.ac.id/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group inline-flex items-center gap-1 py-1.5 text-sm text-cream/85 transition-colors hover:text-white hover:underline md:py-1"
                >
                  <span>Ditmawa ITB</span>
                  <ArrowUpRight className="h-3.5 w-3.5 stroke-[1.5] text-cream/55 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom colophon bar */}
        <div className="flex flex-col justify-between gap-3 border-t border-white/12 pt-5 text-xs text-cream/65 tabular-nums sm:flex-row sm:items-center">
          <span>Ganesha Model United Nations Club ITB, UKM under KM ITB and Ditmawa ITB</span>
          <div className="flex items-center justify-between gap-4 sm:justify-end">
            <span>gmuncitb.org, Ganesha Campus, Bandung</span>
            <button
              type="button"
              onClick={scrollToTop}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[5px] border border-white/15 px-2.5 py-1 text-xs font-medium text-cream/80 transition-colors hover:border-white/35 hover:bg-white/8 hover:text-white"
            >
              <span>Top</span>
              <ArrowUp className="h-3.5 w-3.5 stroke-[1.5]" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
