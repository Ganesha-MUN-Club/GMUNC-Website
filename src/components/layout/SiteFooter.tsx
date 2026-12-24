import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { extractInstagramHandle } from '../../lib/contactLinks';
import { prefetchRoute } from '../../lib/routePrefetch';
import { BrandCrestImg } from '../ui/BrandCrestImg';

export function SiteFooter() {
  const { settings } = useSiteContent();
  const igHandle = extractInstagramHandle(settings.socialLinks.instagram);

  return (
    <footer className="band-morph-footer py-8 text-white md:py-10">
      <div className="page-container">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr] lg:gap-8">
          <div>
            <div className="mb-2 flex items-center gap-3">
              <Link
                to="/"
                title="Ganesha Model United Nations Club ITB"
                className="brand-shine-dark h-[52px] w-[52px] shrink-0"
              >
                <BrandCrestImg
                  alt="GMUNC ITB Crest"
                  size="sm"
                  className="h-[44px] w-[44px] object-contain brightness-0 invert"
                />
              </Link>
              <strong className="font-serif text-[19px] leading-tight font-semibold text-white">
                Ganesha Model United Nations Club ITB
              </strong>
            </div>
            <p className="m-0 max-w-[36ch] text-[13px] leading-relaxed text-cream/75">
              Est. 2011. Student-run Model United Nations &amp; diplomacy club (UKM) at ITB.
            </p>
          </div>

          <div>
            <p className="mt-0 mb-2 text-xs font-semibold text-white">Navigation</p>
            <Link
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
              to="/about"
              onMouseEnter={() => prefetchRoute('/about')}
              onFocus={() => prefetchRoute('/about')}
            >
              About
            </Link>
            <Link
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
              to="/awards"
              onMouseEnter={() => prefetchRoute('/awards')}
              onFocus={() => prefetchRoute('/awards')}
            >
              Awards
            </Link>
            <Link
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
              to="/about#faq"
              onMouseEnter={() => prefetchRoute('/about')}
              onFocus={() => prefetchRoute('/about')}
            >
              FAQ
            </Link>
            <Link
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
              to="/letters"
              onMouseEnter={() => prefetchRoute('/letters')}
              onFocus={() => prefetchRoute('/letters')}
            >
              Letter Request
            </Link>
          </div>

          <div>
            <p className="mt-0 mb-2 text-xs font-semibold text-white">Outreach</p>
            <Link
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
              to="/contact"
              onMouseEnter={() => prefetchRoute('/contact')}
              onFocus={() => prefetchRoute('/contact')}
            >
              Contact &amp; Partnerships
            </Link>
            <a
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
              href={settings.socialLinks.instagram}
              target="_blank"
              rel="noopener noreferrer"
            >
              @{igHandle}
            </a>
            <a
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
              href={`mailto:${settings.contactEmail}`}
            >
              {settings.contactEmail}
            </a>
          </div>

          <div>
            <p className="mt-0 mb-2 text-xs font-semibold text-white">Governance &amp; Oversight</p>
            <a
              href="https://km.itb.ac.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
            >
              KM ITB &rarr;
            </a>
            <a
              href="https://kemahasiswaan.itb.ac.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="block py-1.5 text-sm text-cream/80 transition-colors hover:text-white hover:underline md:py-0.5"
            >
              Ditmawa ITB &rarr;
            </a>
          </div>
        </div>

        <div className="mt-6 flex flex-col justify-between gap-2 border-t border-white/15 pt-4 text-xs text-cream/70 tabular-nums sm:flex-row sm:items-center">
          <span>
            Ganesha Model United Nations Club ITB, student-run UKM under KM ITB and Direktorat
            Kemahasiswaan ITB (Ditmawa)
          </span>
          <span>gmuncitb.org, Ganesha Campus, Bandung</span>
        </div>
      </div>
    </footer>
  );
}
