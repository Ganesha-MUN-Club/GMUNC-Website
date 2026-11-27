import { useSiteContent } from '../context/SiteContentContext';
import { AdministrationSection } from '../features/administration/AdministrationSection';
import { AwardsPreviewSection } from '../features/awards/AwardsPreviewSection';
import { CouncilChamberHero } from '../features/hero/CouncilChamberHero';
import { InstagramSection } from '../features/instagram/InstagramSection';
import { LocationSection } from '../features/location/LocationSection';

/**
 * Primary Landing Page scroll order:
 * 1. Chair's-POV Council Diorama Hero
 * 2. Current Administration Portrait & Pillars
 * 3. Latest @gmunc.itb Instagram Strip
 * 4. Compact Left-Shifting Carousel of Award Certificates
 * 5. ITB Campus Location
 */
export function HomePage() {
  const { settings, administration, awards } = useSiteContent();

  return (
    <>
      <CouncilChamberHero title={settings.heroTitle} subtitle={settings.heroSubtitle} />
      <AdministrationSection profile={administration} />
      <InstagramSection
        feedUrl={settings.instagramFeedUrl}
        instagramProfileUrl={settings.socialLinks.instagram}
      />
      <AwardsPreviewSection awards={awards} />
      <LocationSection settings={settings} />
    </>
  );
}
