import { FeatureErrorBoundary } from '../components/ui/FeatureErrorBoundary';
import { useSiteContent } from '../context/SiteContentContext';
import { AdministrationSection } from '../features/administration/AdministrationSection';
import { AwardsPreviewSection } from '../features/awards/AwardsPreviewSection';
import { CouncilChamberHero } from '../features/hero/CouncilChamberHero';
import { InstagramSection } from '../features/instagram/InstagramSection';
import { LocationSection } from '../features/location/LocationSection';

function HeroStaticFallback({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section
      id="top"
      aria-label="GMUNC Council Chamber Hero"
      className="relative flex h-[430px] w-full items-center justify-center overflow-hidden border-b border-border bg-[#f1f3f7] px-5 md:h-[clamp(460px,63vh,560px)]"
    >
      <div className="max-w-[820px] text-center">
        <h1 className="m-0 font-serif text-[clamp(24px,3.2vw,42px)] leading-[1.08] font-medium tracking-[-0.02em] text-ink">
          {title}
        </h1>
        <p className="mt-1 pl-[0.28em] text-[clamp(12px,1.15vw,15px)] font-bold tracking-[0.28em] text-navy uppercase">
          {subtitle}
        </p>
      </div>
    </section>
  );
}

/**
 * Primary Landing Page scroll order:
 * 1. Chair's-POV Council Diorama Hero
 * 2. Current Administration Portrait & Pillars
 * 3. Latest @gmunc_itb Instagram Strip
 * 4. Compact Left-Shifting Carousel of Award Certificates
 * 5. ITB Campus Location
 */
export function HomePage() {
  const { settings, administration, awards } = useSiteContent();

  return (
    <>
      <FeatureErrorBoundary
        featureName="Council Chamber Hero"
        fallback={<HeroStaticFallback title={settings.heroTitle} subtitle={settings.heroSubtitle} />}
      >
        <CouncilChamberHero title={settings.heroTitle} subtitle={settings.heroSubtitle} />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="Administration Section">
        <AdministrationSection profile={administration} />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="Instagram Strip">
        <InstagramSection
          feedUrl={settings.instagramFeedUrl}
          instagramProfileUrl={settings.socialLinks.instagram}
        />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="Awards Preview">
        <AwardsPreviewSection awards={awards} />
      </FeatureErrorBoundary>
      <FeatureErrorBoundary featureName="ITB Location Map">
        <LocationSection settings={settings} />
      </FeatureErrorBoundary>
    </>
  );
}
