import { FeatureErrorBoundary } from '../components/ui/FeatureErrorBoundary';
import { useSiteContent } from '../context/SiteContentContext';
import { AdministrationSection } from '../features/administration/AdministrationSection';
import { AwardsPreviewSection } from '../features/awards/AwardsPreviewSection';
import { CouncilChamberHero } from '../features/hero/CouncilChamberHero';
import { ClubIdentityStrip } from '../features/home/ClubIdentityStrip';
import { InstagramSection } from '../features/instagram/InstagramSection';
import { LocationSection } from '../features/location/LocationSection';

function HeroStaticFallback({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section
      id="top"
      aria-label="GMUNC Council Chamber Hero"
      className="relative flex h-[430px] w-full items-center justify-center overflow-hidden bg-[#f8f7f3] px-5 md:h-[clamp(460px,63vh,560px)]"
    >
      <div className="max-w-[820px] text-center">
        <h1 className="m-0 font-serif text-[clamp(30px,3.8vw,50px)] leading-[1.04] font-medium tracking-[-0.02em] text-ink">
          {title}
        </h1>
        <p className="mt-2 mb-0 text-xs font-semibold tracking-[0.08em] text-navy">
          {subtitle}
        </p>
        <p className="mt-1 mb-0 text-xs font-medium text-ink-muted tabular-nums">
          Est. 2011
        </p>
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[5] h-24 bg-gradient-to-b from-transparent via-[#f8f7f3]/80 to-[#f8f7f3]"
      />
    </section>
  );
}

/**
 * Primary Landing Page scroll order:
 * 1. Chair's-POV Council Diorama Hero
 * 2. Institutional Identity & Proof Strip (Est. 2011, Metrics, Flagship Circuits)
 * 3. Delegation Honours Left-Shifting Carousel
 * 4. Current Administration Portrait Spotlight (Past Cabinets Archive on /about#cabinets)
 * 5. Latest @gmunc_itb Instagram Strip
 * 6. ITB Campus Location & Dual-Audience Next Steps
 */
export function HomePage() {
  const { settings, administration, awards, loading } = useSiteContent();

  return (
    <>
      <FeatureErrorBoundary
        featureName="Council Chamber Hero"
        fallback={<HeroStaticFallback title={settings.heroTitle} subtitle={settings.heroSubtitle} />}
      >
        <CouncilChamberHero title={settings.heroTitle} subtitle={settings.heroSubtitle} />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="Institutional Identity Strip">
        <ClubIdentityStrip />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="Awards Preview">
        <AwardsPreviewSection awards={awards} loading={loading} />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="Administration Section">
        <AdministrationSection profile={administration} />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="Instagram Strip">
        <InstagramSection
          feedUrl={settings.instagramFeedUrl}
          instagramProfileUrl={settings.socialLinks.instagram}
          postLimit={settings.instagramPostLimit ?? 6}
        />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="ITB Location Map">
        <LocationSection settings={settings} />
      </FeatureErrorBoundary>
    </>
  );
}
