import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  deleteAwardFromFirestore,
  fetchSiteContentFromFirestore,
  importAwardsBatchToFirestore,
  resetCabinetPhotoToDefault,
  saveAdministrationToFirestore,
  saveCabinetPhotoToFirestore,
  saveFaqsToFirestore,
  saveSiteSettingsToFirestore,
  seedDefaultsToFirestore,
  sortAwardsNewestFirst,
  upsertAwardInFirestore
} from '../lib/contentRepo';
import {
  DEFAULT_ADMINISTRATION,
  DEFAULT_FAQS,
  DEFAULT_SITE_SETTINGS
} from '../lib/defaultContent';
import type {
  Award,
  CabinetMediaAsset,
  CabinetProfile,
  FaqItem,
  SiteSettings
} from '../types/domain';

interface SiteContentContextValue {
  settings: SiteSettings;
  administration: CabinetProfile;
  awards: Award[];
  faqs: FaqItem[];
  source: 'firestore' | 'defaults';
  hasFirestoreDocs: boolean;
  loading: boolean;
  syncError: string | null;
  refreshContent: () => Promise<void>;
  updateAdministration: (profile: CabinetProfile) => Promise<void>;
  uploadCabinetPhoto: (media: CabinetMediaAsset) => Promise<void>;
  restoreDefaultCabinetPhoto: () => Promise<void>;
  upsertAward: (award: Award) => Promise<Award>;
  removeAward: (awardId: string) => Promise<void>;
  importAwardsBatch: (items: Award[]) => Promise<void>;
  updateSiteSettings: (settings: SiteSettings) => Promise<void>;
  updateFaqs: (faqs: FaqItem[]) => Promise<void>;
  initializeFirestoreDefaults: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [administration, setAdministration] = useState<CabinetProfile>(DEFAULT_ADMINISTRATION);
  const [awards, setAwards] = useState<Award[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>(DEFAULT_FAQS);
  const [source, setSource] = useState<'firestore' | 'defaults'>('defaults');
  const [hasFirestoreDocs, setHasFirestoreDocs] = useState(false);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshContent = useCallback(async () => {
    setLoading(true);
    try {
      const snapshot = await fetchSiteContentFromFirestore();
      setSettings(snapshot.settings);
      setAdministration(snapshot.administration);
      setAwards(snapshot.awards);
      setFaqs(snapshot.faqs);
      setSource(snapshot.source);
      setHasFirestoreDocs(snapshot.hasFirestoreDocs);
      setSyncError(null);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not sync with Firestore.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshContent();
  }, [refreshContent]);

  async function updateAdministration(profile: CabinetProfile) {
    await saveAdministrationToFirestore(profile);
    setAdministration(profile);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function uploadCabinetPhoto(media: CabinetMediaAsset) {
    const nextProfile = await saveCabinetPhotoToFirestore(media, administration);
    setAdministration(nextProfile);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function restoreDefaultCabinetPhoto() {
    const nextProfile = await resetCabinetPhotoToDefault(administration);
    setAdministration(nextProfile);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function upsertAward(award: Award): Promise<Award> {
    const saved = await upsertAwardInFirestore(award);
    setAwards((prev) => {
      const filtered = prev.filter((item) => item.id !== saved.id);
      return sortAwardsNewestFirst([...filtered, saved]);
    });
    setSource('firestore');
    setHasFirestoreDocs(true);
    return saved;
  }

  async function removeAward(awardId: string) {
    await deleteAwardFromFirestore(awardId);
    setAwards((prev) => prev.filter((item) => item.id !== awardId));
  }

  async function importAwardsBatch(items: Award[]) {
    const updatedAwards = await importAwardsBatchToFirestore(items);
    setAwards(updatedAwards);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function updateSiteSettings(nextSettings: SiteSettings) {
    await saveSiteSettingsToFirestore(nextSettings);
    setSettings(nextSettings);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function updateFaqs(nextFaqs: FaqItem[]) {
    const saved = await saveFaqsToFirestore(nextFaqs);
    setFaqs(saved);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function initializeFirestoreDefaults() {
    await seedDefaultsToFirestore();
    await refreshContent();
  }

  return (
    <SiteContentContext.Provider
      value={{
        settings,
        administration,
        awards,
        faqs,
        source,
        hasFirestoreDocs,
        loading,
        syncError,
        refreshContent,
        updateAdministration,
        uploadCabinetPhoto,
        restoreDefaultCabinetPhoto,
        upsertAward,
        removeAward,
        importAwardsBatch,
        updateSiteSettings,
        updateFaqs,
        initializeFirestoreDefaults
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent(): SiteContentContextValue {
  const ctx = useContext(SiteContentContext);
  if (!ctx) {
    throw new Error('useSiteContent must be used inside SiteContentProvider');
  }
  return ctx;
}
