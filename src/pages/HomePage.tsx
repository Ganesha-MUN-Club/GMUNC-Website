import { useSiteContent } from '../context/SiteContentContext';
import { AdministrationSection } from '../features/administration/AdministrationSection';
import { AwardsPreviewSection } from '../features/awards/AwardsPreviewSection';
import { CouncilChamberHero } from '../features/hero/CouncilChamberHero';
import { LocationSection } from '../features/location/LocationSection';

/**
 * Primary Landing Page following the locked Variant B 4-section scroll order:
 * 1. Compact Chair's-POV Council Diorama Hero
 * 2. 2026/2027 Administration Portrait & Pillars
 * 3. Compact Left-Shifting Carousel of All Award Certificates (newest at left)
 * 4. ITB Campus Location
 */
export function HomePage() {
  const { settings, administration, awards } = useSiteContent();

  return (
    <>
      <CouncilChamberHero title={settings.heroTitle} subtitle={settings.heroSubtitle} />
      <AdministrationSection profile={administration} />
      <AwardsPreviewSection awards={awards} />
      <LocationSection settings={settings} />
    </>
  );
}
