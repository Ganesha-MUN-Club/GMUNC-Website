import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  deleteAwardFromFirestore,
  fetchSiteContentFromFirestore,
  importAwardsBatchToFirestore,
  resetCabinetPhotoToDefault,
  resetLocationPhotoToDefault,
  saveAdministrationToFirestore,
  saveCabinetPhotoToFirestore,
  saveFaqsToFirestore,
  saveLocationPhotoToFirestore,
  savePastCabinetPhotoToFirestore,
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
  SiteContentSnapshot,
  SiteSettings
} from '../types/domain';

const SITE_CONTENT_CACHE_KEY = 'gmunc_site_content_v1';

function readCachedSnapshot(): SiteContentSnapshot | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(SITE_CONTENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SiteContentSnapshot>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !parsed.settings ||
      !parsed.administration ||
      !Array.isArray(parsed.awards) ||
      !Array.isArray(parsed.faqs)
    ) {
      return null;
    }
    return {
      settings: parsed.settings,
      administration: parsed.administration,
      awards: parsed.awards,
      faqs: parsed.faqs,
      source: parsed.source === 'firestore' ? 'firestore' : 'defaults',
      hasFirestoreDocs: Boolean(parsed.hasFirestoreDocs)
    };
  } catch {
    return null;
  }
}

function writeCachedSnapshot(snapshot: SiteContentSnapshot): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(SITE_CONTENT_CACHE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota or private-browsing errors cleanly.
  }
}

function clearCachedSnapshot(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(SITE_CONTENT_CACHE_KEY);
  } catch {
    // Ignore storage access errors cleanly.
  }
}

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
  uploadCabinetPhoto: (media: CabinetMediaAsset, draftProfile?: CabinetProfile) => Promise<void>;
  uploadPastCabinetPhoto: (
    cabinetId: string,
    media: CabinetMediaAsset,
    draftProfile?: CabinetProfile
  ) => Promise<void>;
  restoreDefaultCabinetPhoto: (draftProfile?: CabinetProfile) => Promise<void>;
  upsertAward: (award: Award) => Promise<Award>;
  removeAward: (awardId: string) => Promise<void>;
  importAwardsBatch: (items: Award[]) => Promise<void>;
  updateSiteSettings: (settings: SiteSettings) => Promise<void>;
  uploadLocationPhoto: (media: CabinetMediaAsset, draftSettings?: SiteSettings) => Promise<void>;
  restoreDefaultLocationPhoto: (draftSettings?: SiteSettings) => Promise<void>;
  updateFaqs: (faqs: FaqItem[]) => Promise<void>;
  initializeFirestoreDefaults: () => Promise<void>;
}

const SiteContentContext = createContext<SiteContentContextValue | null>(null);

export function SiteContentProvider({ children }: { children: ReactNode }) {
  const [initialCache] = useState<SiteContentSnapshot | null>(() => readCachedSnapshot());
  const [settings, setSettings] = useState<SiteSettings>(
    () => initialCache?.settings ?? DEFAULT_SITE_SETTINGS
  );
  const [administration, setAdministration] = useState<CabinetProfile>(
    () => initialCache?.administration ?? DEFAULT_ADMINISTRATION
  );
  const [awards, setAwards] = useState<Award[]>(() => initialCache?.awards ?? []);
  const [faqs, setFaqs] = useState<FaqItem[]>(() => initialCache?.faqs ?? DEFAULT_FAQS);
  const [source, setSource] = useState<'firestore' | 'defaults'>(
    () => initialCache?.source ?? 'defaults'
  );
  const [hasFirestoreDocs, setHasFirestoreDocs] = useState(
    () => initialCache?.hasFirestoreDocs ?? false
  );
  const [loading, setLoading] = useState(() => initialCache === null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const refreshContent = useCallback(async () => {
    setLoading((prev) => (initialCache ? prev : true));
    try {
      const snapshot = await fetchSiteContentFromFirestore();
      setSettings(snapshot.settings);
      setAdministration(snapshot.administration);
      setAwards(snapshot.awards);
      setFaqs(snapshot.faqs);
      setSource(snapshot.source);
      setHasFirestoreDocs(snapshot.hasFirestoreDocs);
      setSyncError(null);
      writeCachedSnapshot(snapshot);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not sync with Firestore.');
    } finally {
      setLoading(false);
    }
  }, [initialCache]);

  useEffect(() => {
    void refreshContent();
  }, [refreshContent]);

  async function updateAdministration(profile: CabinetProfile) {
    await saveAdministrationToFirestore(profile);
    clearCachedSnapshot();
    setAdministration(profile);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function uploadCabinetPhoto(media: CabinetMediaAsset, draftProfile?: CabinetProfile) {
    const baseProfile = draftProfile ?? administration;
    const nextProfile = await saveCabinetPhotoToFirestore(media, baseProfile);
    clearCachedSnapshot();
    setAdministration(nextProfile);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function uploadPastCabinetPhoto(
    cabinetId: string,
    media: CabinetMediaAsset,
    draftProfile?: CabinetProfile
  ) {
    const baseProfile = draftProfile ?? administration;
    const nextProfile = await savePastCabinetPhotoToFirestore(cabinetId, media, baseProfile);
    clearCachedSnapshot();
    setAdministration(nextProfile);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function restoreDefaultCabinetPhoto(draftProfile?: CabinetProfile) {
    const baseProfile = draftProfile ?? administration;
    const nextProfile = await resetCabinetPhotoToDefault(baseProfile);
    clearCachedSnapshot();
    setAdministration(nextProfile);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function upsertAward(award: Award): Promise<Award> {
    const saved = await upsertAwardInFirestore(award);
    clearCachedSnapshot();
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
    clearCachedSnapshot();
    setAwards((prev) => prev.filter((item) => item.id !== awardId));
  }

  async function importAwardsBatch(items: Award[]) {
    const updatedAwards = await importAwardsBatchToFirestore(items);
    clearCachedSnapshot();
    setAwards(updatedAwards);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function updateSiteSettings(nextSettings: SiteSettings) {
    await saveSiteSettingsToFirestore(nextSettings);
    clearCachedSnapshot();
    setSettings(nextSettings);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function uploadLocationPhoto(media: CabinetMediaAsset, draftSettings?: SiteSettings) {
    const baseSettings = draftSettings ?? settings;
    const nextSettings = await saveLocationPhotoToFirestore(media, baseSettings);
    clearCachedSnapshot();
    setSettings(nextSettings);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function restoreDefaultLocationPhoto(draftSettings?: SiteSettings) {
    const baseSettings = draftSettings ?? settings;
    const nextSettings = await resetLocationPhotoToDefault(baseSettings);
    clearCachedSnapshot();
    setSettings(nextSettings);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function updateFaqs(nextFaqs: FaqItem[]) {
    const saved = await saveFaqsToFirestore(nextFaqs);
    clearCachedSnapshot();
    setFaqs(saved);
    setSource('firestore');
    setHasFirestoreDocs(true);
  }

  async function initializeFirestoreDefaults() {
    await seedDefaultsToFirestore();
    clearCachedSnapshot();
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
        uploadPastCabinetPhoto,
        restoreDefaultCabinetPhoto,
        upsertAward,
        removeAward,
        importAwardsBatch,
        updateSiteSettings,
        uploadLocationPhoto,
        restoreDefaultLocationPhoto,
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
