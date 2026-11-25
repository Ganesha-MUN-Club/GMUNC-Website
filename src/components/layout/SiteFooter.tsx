import { Link } from 'react-router-dom';
import { useSiteContent } from '../../context/SiteContentContext';

export function SiteFooter() {
  const { settings } = useSiteContent();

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
              <strong className="text-[15px]">Ganesha Model United Nations Club ITB</strong>
            </div>
            <p className="m-0 max-w-[34ch] text-[13px] text-[#a1a1aa]">
              Sanctuary, Substance, and Agility. Official public hub for the 2026/2027 ITB
              administration.
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold tracking-[0.1em] text-[#a1a1aa] uppercase">
              Navigation
            </p>
            <a className="block py-1 text-sm hover:text-cream hover:underline" href="/#administration">
              2026/2027 Administration
            </a>
            <Link className="block py-1 text-sm hover:text-cream hover:underline" to="/awards">
              Awards &amp; Certificates
            </Link>
            <Link className="block py-1 text-sm hover:text-cream hover:underline" to="/letters">
              Letter Request
            </Link>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold tracking-[0.1em] text-[#a1a1aa] uppercase">
              Partners &amp; Freshmen
            </p>
            <Link className="block py-1 text-sm hover:text-cream hover:underline" to="/contact#partners">
              B2O Sponsorship &amp; CSR
            </Link>
            <Link className="block py-1 text-sm hover:text-cream hover:underline" to="/contact#faq">
              Beginner MUN FAQ
            </Link>
            <a
              className="block py-1 text-sm hover:text-cream hover:underline"
              href={`mailto:${settings.contactEmail}`}
            >
              {settings.contactEmail}
            </a>
          </div>

          <div>
            <p className="mb-3 text-xs font-bold tracking-[0.1em] text-[#a1a1aa] uppercase">
              Member Gateway
            </p>
            {settings.memberGatewayLinks.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="block py-1 text-sm hover:text-cream hover:underline"
              >
                {item.label} &rarr;
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
