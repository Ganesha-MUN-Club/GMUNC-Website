import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';
import { extractInstagramHandle } from '../../lib/contactLinks';

export function SiteFooter() {
  const { settings } = useSiteContent();
  const igHandle = extractInstagramHandle(settings.socialLinks.instagram);

  return (
    <footer className="bg-[#111114] pt-14 pb-10 text-[#e4e4e7]">
      <div className="mx-auto max-w-[1220px] px-6">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <div className="mb-3 flex items-center gap-3">
              <img
                src="/brand/gmunc-logo.png"
                alt="GMUNC ITB Crest"
                className="h-10 w-10 object-contain opacity-95 invert"
              />
              <strong className="text-[15px] font-semibold text-white">
                Ganesha Model United Nations Club ITB
              </strong>
            </div>
            <p className="m-0 max-w-[34ch] text-[13px] leading-relaxed text-[#a1a1aa]">
              Sanctuary, Substance, and Agility. Official public hub for the 2026/2027 ITB
              administration.
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold text-[#a1a1aa]">Navigation</p>
            <Link
              className="block py-1 text-sm text-[#e4e4e7] transition-colors hover:text-white hover:underline"
              to="/about"
            >
              About
            </Link>
            <Link
              className="block py-1 text-sm text-[#e4e4e7] transition-colors hover:text-white hover:underline"
              to="/awards"
            >
              Awards
            </Link>
            <Link
              className="block py-1 text-sm text-[#e4e4e7] transition-colors hover:text-white hover:underline"
              to="/letters"
            >
              Letter Request
            </Link>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold text-[#a1a1aa]">Partners &amp; Inquiries</p>
            <Link
              className="block py-1 text-sm text-[#e4e4e7] transition-colors hover:text-white hover:underline"
              to="/contact"
            >
              Contact &amp; Partnerships
            </Link>
            <a
              className="block py-1 text-sm text-[#e4e4e7] transition-colors hover:text-white hover:underline"
              href={settings.socialLinks.instagram}
              target="_blank"
              rel="noopener noreferrer"
            >
              @{igHandle}
            </a>
            <a
              className="block py-1 text-sm text-[#e4e4e7] transition-colors hover:text-white hover:underline"
              href={`mailto:${settings.contactEmail}`}
            >
              {settings.contactEmail}
            </a>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold text-[#a1a1aa]">Member Gateway</p>
            {settings.memberGatewayLinks.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="block py-1 text-sm text-[#e4e4e7] transition-colors hover:text-white hover:underline"
              >
                {item.label} &rarr;
              </a>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs text-[#a1a1aa] sm:flex-row sm:items-center">
          <span>Ganesha Model United Nations Club ITB</span>
          <span>Ganesha Campus, Bandung</span>
        </div>
      </div>
    </footer>
  );
}
