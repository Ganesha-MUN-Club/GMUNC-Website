import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { extractInstagramHandle } from '../../lib/contactLinks';
import { prefetchRoute } from '../../lib/routePrefetch';
import { BrandCrestImg } from '../ui/BrandCrestImg';

export function SiteFooter() {
  const { settings } = useSiteContent();
  const igHandle = extractInstagramHandle(settings.socialLinks.instagram);

  return (
    <footer className="band-morph-footer pt-16 pb-12 text-ink">
      <div className="page-container">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <Link
                to="/"
                title="Ganesha Model United Nations Club ITB"
                className="brand-shine h-[56px] w-[56px] shrink-0"
              >
                <BrandCrestImg
                  alt="GMUNC ITB Crest"
                  size="sm"
                  className="h-[46px] w-[46px] object-contain"
                />
              </Link>
              <strong className="font-serif text-[20px] leading-tight font-semibold text-ink">
                Ganesha Model United Nations Club ITB
              </strong>
            </div>
            <p className="m-0 max-w-[36ch] text-[13px] leading-relaxed text-ink-muted">
              Est. 2011. Student-run Model United Nations &amp; diplomacy society (UKM) at ITB.
            </p>
          </div>

          <div>
            <p className="mt-0 mb-3 text-xs font-semibold text-navy">Navigation</p>
            <Link
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
              to="/about"
              onMouseEnter={() => prefetchRoute('/about')}
              onFocus={() => prefetchRoute('/about')}
            >
              About
            </Link>
            <Link
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
              to="/awards"
              onMouseEnter={() => prefetchRoute('/awards')}
              onFocus={() => prefetchRoute('/awards')}
            >
              Awards
            </Link>
            <Link
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
              to="/about#faq"
              onMouseEnter={() => prefetchRoute('/about')}
              onFocus={() => prefetchRoute('/about')}
            >
              FAQ
            </Link>
            <Link
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
              to="/letters"
              onMouseEnter={() => prefetchRoute('/letters')}
              onFocus={() => prefetchRoute('/letters')}
            >
              Letter Request
            </Link>
          </div>

          <div>
            <p className="mt-0 mb-3 text-xs font-semibold text-navy">Outreach</p>
            <Link
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
              to="/contact"
              onMouseEnter={() => prefetchRoute('/contact')}
              onFocus={() => prefetchRoute('/contact')}
            >
              Contact &amp; Partnerships
            </Link>
            <a
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
              href={settings.socialLinks.instagram}
              target="_blank"
              rel="noopener noreferrer"
            >
              @{igHandle}
            </a>
            <a
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
              href={`mailto:${settings.contactEmail}`}
            >
              {settings.contactEmail}
            </a>
          </div>

          <div>
            <p className="mt-0 mb-3 text-xs font-semibold text-navy">Governance &amp; Oversight</p>
            <a
              href="https://km.itb.ac.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
            >
              KM ITB &rarr;
            </a>
            <a
              href="https://kemahasiswaan.itb.ac.id/"
              target="_blank"
              rel="noopener noreferrer"
              className="block py-2 text-sm text-ink-muted transition-colors hover:text-navy hover:underline md:py-1"
            >
              Ditmawa ITB &rarr;
            </a>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-2 border-t border-navy/10 pt-6 text-xs text-ink-muted tabular-nums sm:flex-row sm:items-center">
          <span>
            Ganesha Model United Nations Club ITB &middot; Student-run UKM under KM ITB and
            Direktorat Kemahasiswaan ITB (Ditmawa).
          </span>
          <span>gmuncitb.org &middot; Ganesha Campus, Bandung</span>
        </div>
      </div>
    </footer>
  );
}
