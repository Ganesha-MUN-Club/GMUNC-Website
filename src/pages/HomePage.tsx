import { AdministrationSection } from '../features/administration/AdministrationSection';
import { AwardsPreviewSection } from '../features/awards/AwardsPreviewSection';
import { CouncilChamberHero } from '../features/hero/CouncilChamberHero';
import { LocationSection } from '../features/location/LocationSection';
import {
  getCurrentAdministration,
  getFeaturedAwards,
  getSiteSettings
} from '../lib/contentRepo';

/**
 * Primary Landing Page following the locked Variant B 4-section scroll order:
 * 1. Compact Chair's-POV Council Diorama Hero
 * 2. 2026/2027 Administration Portrait & Pillars
 * 3. Featured Boilerplate Award Certificates
 * 4. ITB Campus Location
 */
export function HomePage() {
  const settings = getSiteSettings();
  const administration = getCurrentAdministration();
  const featuredAwards = getFeaturedAwards(3);

  return (
    <>
      <CouncilChamberHero title={settings.heroTitle} subtitle={settings.heroSubtitle} />
      <AdministrationSection profile={administration} />
      <AwardsPreviewSection awards={featuredAwards} />
      <LocationSection settings={settings} />
    </>
  );
}
