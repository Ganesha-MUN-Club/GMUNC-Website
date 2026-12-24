import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch
} from 'firebase/firestore/lite';
import { normalizeInstagramProfileUrl, sanitizeExternalHttpsUrl } from './contactLinks';
import {
  DEFAULT_ADMINISTRATION,
  DEFAULT_AWARDS,
  DEFAULT_FAQS,
  DEFAULT_SITE_SETTINGS
} from './defaultContent';
import { CABINET_MEDIA_REF, getFirebaseDb } from './firebase';
import type {
  Award,
  AwardFilterCriteria,
  CabinetMediaAsset,
  CabinetProfile,
  FaqItem,
  PastCabinetEntry,
  PillarItem,
  SiteContentSnapshot,
  SiteSettings
} from '../types/domain';

export function normalizeAwardEventDate(
  eventDate: string,
  fallbackYear?: number
): { eventDate: string; year: number } {
  const trimmed = (eventDate ?? '').trim();
  const match = /^(\d{4})-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?$/.exec(trimmed);
  if (match) {
    const parsedYear = Number(match[1]);
    const clampedYear = Math.min(2100, Math.max(2000, parsedYear));
    return {
      eventDate: match[3] ? `${clampedYear}-${match[2]}-${match[3]}` : `${clampedYear}-${match[2]}`,
      year: clampedYear
    };
  }
  const rawFallback = Number.isFinite(fallbackYear)
    ? Math.trunc(Number(fallbackYear))
    : new Date().getFullYear();
  const clampedFallback = Math.min(2100, Math.max(2000, rawFallback));
  return {
    eventDate: `${clampedFallback}-01`,
    year: clampedFallback
  };
}

export function sortAwardsNewestFirst(awards: Award[]): Award[] {
  return [...awards].sort((a, b) => {
    const normA = normalizeAwardEventDate(a.eventDate, a.year);
    const normB = normalizeAwardEventDate(b.eventDate, b.year);
    if (normB.year !== normA.year) return normB.year - normA.year;
    const dateCompare = normB.eventDate.localeCompare(normA.eventDate);
    if (dateCompare !== 0) return dateCompare;
    const createdDiff = (b.createdAt ?? 0) - (a.createdAt ?? 0);
    if (createdDiff !== 0) return createdDiff;
    return a.orderWeight - b.orderWeight;
  });
}

export function getSiteSettings(): SiteSettings {
  return DEFAULT_SITE_SETTINGS;
}

export function getCurrentAdministration(): CabinetProfile {
  return DEFAULT_ADMINISTRATION;
}

export function getAwards(): Award[] {
  return sortAwardsNewestFirst(DEFAULT_AWARDS);
}

export function getFaqItems(): FaqItem[] {
  return DEFAULT_FAQS;
}

export function filterAwards(awards: Award[], criteria: AwardFilterCriteria): Award[] {
  const query = (criteria.query ?? '').trim().toLowerCase();
  const rank = criteria.rank && criteria.rank !== 'ALL' ? criteria.rank.toLowerCase() : '';

  return awards.filter((award) => {
    if (rank && award.awardTitle.toLowerCase() !== rank) {
      return false;
    }
    if (!query) {
      return true;
    }

    const haystack = [
      award.fullName,
      award.awardTitle,
      award.countryOrRole,
      award.council,
      award.conference
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(query);
  });
}

export function sanitizeDocId(raw: string, fallbackPrefix: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  if (cleaned.length >= 2) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}`;
}

function serializeAwardPayload(award: Award, now: number) {
  const cleanDelegates = award.delegates.map((d) => d.trim()).filter(Boolean);
  const { eventDate, year } = normalizeAwardEventDate(award.eventDate, award.year);
  return {
    fullName: award.fullName.trim().slice(0, 160),
    delegates: (cleanDelegates.length > 0 ? cleanDelegates : [award.fullName.trim()]).slice(0, 10),
    awardTitle: award.awardTitle.trim().slice(0, 100),
    countryOrRole: award.countryOrRole.trim().slice(0, 120),
    council: award.council.trim().slice(0, 160),
    conference: award.conference.trim().slice(0, 160),
    year,
    eventDate: eventDate.slice(0, 20),
    orderWeight: Number.isFinite(award.orderWeight) ? award.orderWeight : 10,
    createdAt: typeof award.createdAt === 'number' ? award.createdAt : now,
    updatedAt: now
  };
}

export function buildPastCabinetMediaId(cabinetId: string): string {
  const rawSlug = cabinetId
    .toLowerCase()
    .replace(/^cabinet[_-]+/, '')
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^[_-]+|[_-]+$/g, '')
    .slice(0, 30);
  const safeSlug = rawSlug.length >= 2 ? rawSlug : `past_${Date.now().toString(36).slice(-6)}`;
  return `cabinet_${safeSlug}`;
}

export function buildPastCabinetMediaRef(cabinetId: string): string {
  return `firestore://site_media/${buildPastCabinetMediaId(cabinetId)}`;
}

function serializePastCabinetEntry(entry: PastCabinetEntry, idx: number): PastCabinetEntry {
  const safeId = sanitizeDocId(entry.id || entry.tenureLabel || `past-${idx + 1}`, `past-${idx + 1}`);
  const rawPhoto = (entry.groupPhotoUrl ?? '').trim();
  const storedPhotoUrl = rawPhoto.startsWith('data:')
    ? buildPastCabinetMediaRef(safeId)
    : rawPhoto.slice(0, 2048);

  const serializedPillars: PillarItem[] | undefined = Array.isArray(entry.pillars)
    ? entry.pillars
        .filter((p) => p.title.trim() || p.description.trim())
        .slice(0, 6)
        .map((pillar, pIdx) => ({
          number: (pillar.number || String(pIdx + 1).padStart(2, '0')).trim().slice(0, 10),
          title: pillar.title.trim().slice(0, 80),
          description: pillar.description.trim().slice(0, 400)
        }))
    : undefined;

  return {
    id: safeId,
    tenureLabel: entry.tenureLabel.trim().slice(0, 100) || `Past Administration ${idx + 1}`,
    headline: entry.headline.trim().slice(0, 200) || 'Previous GMUNC ITB Cabinet',
    summary: entry.summary.trim().slice(0, 1500),
    groupPhotoUrl: storedPhotoUrl,
    ...(serializedPillars && serializedPillars.length > 0 ? { pillars: serializedPillars } : {})
  };
}

function serializeAdministrationPayload(profile: CabinetProfile, now: number) {
  const storedPhotoUrl = profile.groupPhotoUrl.startsWith('data:')
    ? CABINET_MEDIA_REF
    : profile.groupPhotoUrl.trim().slice(0, 2048) || DEFAULT_ADMINISTRATION.groupPhotoUrl;

  const basePayload: Record<string, unknown> = {
    tenureLabel: profile.tenureLabel.trim().slice(0, 100),
    headline: profile.headline.trim().slice(0, 200),
    summary: profile.summary.trim().slice(0, 1500),
    groupPhotoUrl: storedPhotoUrl,
    pillars: profile.pillars.slice(0, 6).map((pillar, idx) => ({
      number: (pillar.number || String(idx + 1).padStart(2, '0')).trim().slice(0, 10),
      title: pillar.title.trim().slice(0, 80),
      description: pillar.description.trim().slice(0, 400)
    })),
    updatedAt: now
  };

  if (Array.isArray(profile.pastCabinets)) {
    basePayload.pastCabinets = profile.pastCabinets
      .slice(0, 10)
      .map((item, idx) => serializePastCabinetEntry(item, idx));
  }

  return basePayload;
}

function sanitizeBeholdFeedUrl(raw: unknown): string {
  if (typeof raw !== 'string') {
    return '';
  }
  const sliced = raw.trim().slice(0, 300);
  if (!sliced) {
    return '';
  }
  const safeHttps = sanitizeExternalHttpsUrl(sliced, '');
  return safeHttps.startsWith('https://feeds.behold.so/') ? safeHttps : '';
}

function sanitizeAdministrationPhotoUrl(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    return DEFAULT_ADMINISTRATION.groupPhotoUrl;
  }
  const trimmed = raw.trim();
  if (
    trimmed === CABINET_MEDIA_REF ||
    /^\/[a-zA-Z0-9_-][a-zA-Z0-9_./-]*$/.test(trimmed) ||
    /^data:image\/(?:webp|jpeg|png);base64,/.test(trimmed)
  ) {
    return trimmed;
  }
  return sanitizeExternalHttpsUrl(trimmed, DEFAULT_ADMINISTRATION.groupPhotoUrl);
}

const LOCATION_MEDIA_REF = 'firestore://site_media/location_photo';

function sanitizeLocationPhotoUrl(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.trim()) {
    return DEFAULT_SITE_SETTINGS.locationPhotoUrl ?? '/images/itb-ganesha-aerial.jpg';
  }
  const trimmed = raw.trim();
  if (
    trimmed === LOCATION_MEDIA_REF ||
    /^\/[a-zA-Z0-9_-][a-zA-Z0-9_./-]*$/.test(trimmed) ||
    /^data:image\/(?:webp|jpeg|png);base64,/.test(trimmed)
  ) {
    return trimmed;
  }
  return sanitizeExternalHttpsUrl(
    trimmed,
    DEFAULT_SITE_SETTINGS.locationPhotoUrl ?? '/images/itb-ganesha-aerial.jpg'
  );
}

export function serializeSiteSettingsPayload(settings: SiteSettings, now: number) {
  const storedLocationPhoto = settings.locationPhotoUrl?.startsWith('data:')
    ? LOCATION_MEDIA_REF
    : sanitizeLocationPhotoUrl(settings.locationPhotoUrl).slice(0, 2048);

  return {
    heroTitle: settings.heroTitle.trim().slice(0, 200),
    heroSubtitle: settings.heroSubtitle.trim().slice(0, 200),
    locationName: settings.locationName.trim().slice(0, 200),
    universityFullName: settings.universityFullName.trim().slice(0, 200),
    locationAddress: settings.locationAddress.trim().slice(0, 1500),
    locationCoordinates: settings.locationCoordinates.trim().slice(0, 200),
    locationMapUrl: sanitizeExternalHttpsUrl(settings.locationMapUrl.trim().slice(0, 1000), ''),
    locationPhotoUrl: storedLocationPhoto,
    locationCaption: (settings.locationCaption ?? DEFAULT_SITE_SETTINGS.locationCaption ?? '')
      .trim()
      .slice(0, 240),
    secretariatLabel: settings.secretariatLabel.trim().slice(0, 200),
    contactEmail: settings.contactEmail.trim().slice(0, 200),
    b2oSummary: settings.b2oSummary.trim().slice(0, 1500),
    instagramFeedUrl: sanitizeBeholdFeedUrl(settings.instagramFeedUrl),
    instagramPostLimit: settings.instagramPostLimit === 12 ? 12 : 6,
    socialLinks: {
      instagram: normalizeInstagramProfileUrl(settings.socialLinks.instagram).slice(0, 500),
      linkedin: sanitizeExternalHttpsUrl(settings.socialLinks.linkedin.trim().slice(0, 500), '')
    },
    memberGatewayLinks: settings.memberGatewayLinks.slice(0, 12).map((item, idx) => ({
      id: sanitizeDocId(item.id || item.label || `link-${idx + 1}`, 'gateway'),
      label: item.label.trim().slice(0, 120),
      url: sanitizeExternalHttpsUrl(item.url.trim().slice(0, 500), ''),
      description: item.description.trim().slice(0, 300)
    })),
    updatedAt: now
  };
}

export function hydrateSiteSettings(data: Partial<SiteSettings>): SiteSettings {
  const rawInstagram = data.socialLinks?.instagram ?? DEFAULT_SITE_SETTINGS.socialLinks.instagram;
  const rawLinkedin = data.socialLinks?.linkedin ?? DEFAULT_SITE_SETTINGS.socialLinks.linkedin;
  const rawLocationMapUrl = data.locationMapUrl ?? DEFAULT_SITE_SETTINGS.locationMapUrl;
  const rawGatewayLinks = Array.isArray(data.memberGatewayLinks)
    ? data.memberGatewayLinks
    : DEFAULT_SITE_SETTINGS.memberGatewayLinks;

  return {
    ...DEFAULT_SITE_SETTINGS,
    ...data,
    locationMapUrl: sanitizeExternalHttpsUrl(
      rawLocationMapUrl,
      DEFAULT_SITE_SETTINGS.locationMapUrl
    ),
    locationPhotoUrl: sanitizeLocationPhotoUrl(data.locationPhotoUrl),
    locationCaption:
      typeof data.locationCaption === 'string' && data.locationCaption.trim()
        ? data.locationCaption.trim().slice(0, 240)
        : (DEFAULT_SITE_SETTINGS.locationCaption ?? 'Bi-weekly council training'),
    instagramFeedUrl:
      typeof data.instagramFeedUrl === 'string'
        ? sanitizeBeholdFeedUrl(data.instagramFeedUrl)
        : (DEFAULT_SITE_SETTINGS.instagramFeedUrl ?? ''),
    instagramPostLimit: data.instagramPostLimit === 12 ? 12 : 6,
    socialLinks: {
      ...DEFAULT_SITE_SETTINGS.socialLinks,
      ...(data.socialLinks ?? {}),
      instagram: normalizeInstagramProfileUrl(rawInstagram),
      linkedin: sanitizeExternalHttpsUrl(rawLinkedin, '')
    },
    memberGatewayLinks: rawGatewayLinks.map((item) => ({
      ...item,
      url: sanitizeExternalHttpsUrl(item.url, '')
    }))
  };
}

/**
 * Hydrates public website content from Cloud Firestore (Spark Free Tier).
 * Awards are read exclusively from the Firestore `awards` collection.
 */
export async function fetchSiteContentFromFirestore(): Promise<SiteContentSnapshot> {
  const db = getFirebaseDb();
  if (!db) {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      administration: DEFAULT_ADMINISTRATION,
      awards: [],
      faqs: DEFAULT_FAQS,
      source: 'defaults',
      hasFirestoreDocs: false
    };
  }

  const [settingsSnap, adminSnap, awardsSnap, faqsSnap] = await Promise.all([
    getDoc(doc(db, 'site_settings', 'general')),
    getDoc(doc(db, 'administration', 'current')),
    getDocs(collection(db, 'awards')),
    getDocs(collection(db, 'faqs'))
  ]);

  let hasFirestoreDocs = false;
  let settings = DEFAULT_SITE_SETTINGS;
  if (settingsSnap.exists()) {
    hasFirestoreDocs = true;
    const data = settingsSnap.data() as Partial<SiteSettings>;
    settings = hydrateSiteSettings(data);
    if (settings.locationPhotoUrl === LOCATION_MEDIA_REF) {
      try {
        const locMediaSnap = await getDoc(doc(db, 'site_media', 'location_photo'));
        const locMediaData = locMediaSnap.exists()
          ? (locMediaSnap.data() as Partial<CabinetMediaAsset>)
          : null;
        settings = {
          ...settings,
          locationPhotoUrl:
            locMediaData?.dataUrl && typeof locMediaData.dataUrl === 'string'
              ? locMediaData.dataUrl
              : DEFAULT_SITE_SETTINGS.locationPhotoUrl
        };
      } catch {
        settings = {
          ...settings,
          locationPhotoUrl: DEFAULT_SITE_SETTINGS.locationPhotoUrl
        };
      }
    }
  }

  let administration = DEFAULT_ADMINISTRATION;
  if (adminSnap.exists()) {
    hasFirestoreDocs = true;
    const data = adminSnap.data() as Partial<CabinetProfile>;
    let resolvedPhotoUrl =
      typeof data.groupPhotoUrl === 'string' && data.groupPhotoUrl
        ? data.groupPhotoUrl
        : DEFAULT_ADMINISTRATION.groupPhotoUrl;

    if (resolvedPhotoUrl === CABINET_MEDIA_REF) {
      const mediaSnap = await getDoc(doc(db, 'site_media', 'cabinet_current'));
      const mediaData = mediaSnap.exists() ? (mediaSnap.data() as Partial<CabinetMediaAsset>) : null;
      resolvedPhotoUrl =
        mediaData?.dataUrl && typeof mediaData.dataUrl === 'string'
          ? mediaData.dataUrl
          : DEFAULT_ADMINISTRATION.groupPhotoUrl;
    }

    const rawPastCabinets = Array.isArray(data.pastCabinets)
      ? data.pastCabinets
      : (DEFAULT_ADMINISTRATION.pastCabinets ?? []);

    const resolvedPastCabinets = await Promise.all(
      rawPastCabinets.slice(0, 10).map(async (item, idx): Promise<PastCabinetEntry> => {
        const rawUrl = typeof item.groupPhotoUrl === 'string' ? item.groupPhotoUrl.trim() : '';
        let resolvedUrl = '';
        const mediaMatch = /^firestore:\/\/site_media\/(cabinet_[a-z0-9_-]{2,32})$/.exec(rawUrl);
        if (mediaMatch) {
          try {
            const pastSnap = await getDoc(doc(db, 'site_media', mediaMatch[1]));
            const pastMedia = pastSnap.exists()
              ? (pastSnap.data() as Partial<CabinetMediaAsset>)
              : null;
            resolvedUrl =
              pastMedia?.dataUrl && typeof pastMedia.dataUrl === 'string'
                ? pastMedia.dataUrl
                : '';
          } catch {
            resolvedUrl = '';
          }
        } else if (rawUrl) {
          resolvedUrl = sanitizeAdministrationPhotoUrl(rawUrl);
        }

        const rawPillars = Array.isArray(item.pillars)
          ? item.pillars
              .slice(0, 6)
              .map((p, pIdx) => ({
                number:
                  typeof p.number === 'string' && p.number.trim()
                    ? p.number.trim()
                    : String(pIdx + 1).padStart(2, '0'),
                title: typeof p.title === 'string' ? p.title.trim() : '',
                description: typeof p.description === 'string' ? p.description.trim() : ''
              }))
              .filter((p) => p.title || p.description)
          : undefined;

        return {
          id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `past-${idx + 1}`,
          tenureLabel:
            typeof item.tenureLabel === 'string' && item.tenureLabel.trim()
              ? item.tenureLabel.trim()
              : `Past Administration ${idx + 1}`,
          headline:
            typeof item.headline === 'string' && item.headline.trim()
              ? item.headline.trim()
              : 'Previous GMUNC ITB Cabinet',
          summary: typeof item.summary === 'string' ? item.summary.trim() : '',
          groupPhotoUrl: resolvedUrl,
          ...(rawPillars && rawPillars.length > 0 ? { pillars: rawPillars } : {})
        };
      })
    );

    administration = {
      ...DEFAULT_ADMINISTRATION,
      ...data,
      groupPhotoUrl: sanitizeAdministrationPhotoUrl(resolvedPhotoUrl),
      pillars:
        Array.isArray(data.pillars) && data.pillars.length > 0
          ? data.pillars
          : DEFAULT_ADMINISTRATION.pillars,
      pastCabinets: resolvedPastCabinets
    };
  }

  let awards: Award[] = [];
  if (!awardsSnap.empty) {
    hasFirestoreDocs = true;
    const remoteAwards: Award[] = awardsSnap.docs.map((item) => {
      const data = item.data() as Partial<Award>;
      const normalized = normalizeAwardEventDate(
        typeof data.eventDate === 'string' ? data.eventDate : '',
        typeof data.year === 'number' ? data.year : undefined
      );
      return {
        id: item.id,
        fullName: data.fullName ?? 'Delegate Name',
        delegates: Array.isArray(data.delegates)
          ? data.delegates
          : [data.fullName ?? 'Delegate Name'],
        awardTitle: data.awardTitle ?? 'Delegate Award',
        countryOrRole: data.countryOrRole ?? '',
        council: data.council ?? '',
        conference: data.conference ?? '',
        year: normalized.year,
        eventDate: normalized.eventDate,
        orderWeight: typeof data.orderWeight === 'number' ? data.orderWeight : 10,
        createdAt: typeof data.createdAt === 'number' ? data.createdAt : undefined
      };
    });
    awards = sortAwardsNewestFirst(remoteAwards);
  }

  let faqs = DEFAULT_FAQS;
  if (!faqsSnap.empty) {
    hasFirestoreDocs = true;
    faqs = faqsSnap.docs
      .map((item, idx) => {
        const data = item.data() as Partial<FaqItem>;
        return {
          id: item.id,
          question: data.question ?? '',
          answer: data.answer ?? '',
          orderWeight: typeof data.orderWeight === 'number' ? data.orderWeight : idx + 1
        };
      })
      .filter((faq) => faq.question && faq.answer)
      .sort((a, b) => (a.orderWeight ?? 0) - (b.orderWeight ?? 0));
  }

  return {
    settings,
    administration,
    awards,
    faqs,
    source: hasFirestoreDocs ? 'firestore' : 'defaults',
    hasFirestoreDocs
  };
}

export async function saveAdministrationToFirestore(profile: CabinetProfile): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const now = Date.now();
  await setDoc(doc(db, 'administration', 'current'), serializeAdministrationPayload(profile, now));
}

export async function saveCabinetPhotoToFirestore(
  media: CabinetMediaAsset,
  currentProfile: CabinetProfile
): Promise<CabinetProfile> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const now = Date.now();
  const batch = writeBatch(db);

  batch.set(doc(db, 'site_media', 'cabinet_current'), {
    dataUrl: media.dataUrl,
    mimeType: media.mimeType,
    width: Math.trunc(media.width),
    height: Math.trunc(media.height),
    byteSize: Math.trunc(media.byteSize),
    updatedAt: now
  });

  const nextProfile: CabinetProfile = {
    ...currentProfile,
    groupPhotoUrl: CABINET_MEDIA_REF
  };
  batch.set(doc(db, 'administration', 'current'), serializeAdministrationPayload(nextProfile, now));

  await batch.commit();

  return {
    ...currentProfile,
    groupPhotoUrl: media.dataUrl
  };
}

export async function savePastCabinetPhotoToFirestore(
  cabinetId: string,
  media: CabinetMediaAsset,
  currentProfile: CabinetProfile
): Promise<CabinetProfile> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const now = Date.now();
  const mediaId = buildPastCabinetMediaId(cabinetId);
  const mediaRef = `firestore://site_media/${mediaId}`;
  const batch = writeBatch(db);

  batch.set(doc(db, 'site_media', mediaId), {
    dataUrl: media.dataUrl,
    mimeType: media.mimeType,
    width: Math.trunc(media.width),
    height: Math.trunc(media.height),
    byteSize: Math.trunc(media.byteSize),
    updatedAt: now
  });

  const nextPastCabinetsForStore = (currentProfile.pastCabinets ?? []).map((item) =>
    item.id === cabinetId ? { ...item, groupPhotoUrl: mediaRef } : item
  );
  const nextProfileForStore: CabinetProfile = {
    ...currentProfile,
    pastCabinets: nextPastCabinetsForStore
  };

  batch.set(
    doc(db, 'administration', 'current'),
    serializeAdministrationPayload(nextProfileForStore, now)
  );
  await batch.commit();

  return {
    ...currentProfile,
    pastCabinets: (currentProfile.pastCabinets ?? []).map((item) =>
      item.id === cabinetId ? { ...item, groupPhotoUrl: media.dataUrl } : item
    )
  };
}

export async function resetCabinetPhotoToDefault(
  currentProfile: CabinetProfile
): Promise<CabinetProfile> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const nextProfile: CabinetProfile = {
    ...currentProfile,
    groupPhotoUrl: DEFAULT_ADMINISTRATION.groupPhotoUrl
  };
  await saveAdministrationToFirestore(nextProfile);
  return nextProfile;
}

export async function saveLocationPhotoToFirestore(
  media: CabinetMediaAsset,
  currentSettings: SiteSettings
): Promise<SiteSettings> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const now = Date.now();
  const batch = writeBatch(db);

  batch.set(doc(db, 'site_media', 'location_photo'), {
    dataUrl: media.dataUrl,
    mimeType: media.mimeType,
    width: Math.trunc(media.width),
    height: Math.trunc(media.height),
    byteSize: Math.trunc(media.byteSize),
    updatedAt: now
  });

  const nextSettingsForStore: SiteSettings = {
    ...currentSettings,
    locationPhotoUrl: LOCATION_MEDIA_REF
  };
  batch.set(doc(db, 'site_settings', 'general'), serializeSiteSettingsPayload(nextSettingsForStore, now));
  await batch.commit();

  return {
    ...currentSettings,
    locationPhotoUrl: media.dataUrl
  };
}

export async function resetLocationPhotoToDefault(
  currentSettings: SiteSettings
): Promise<SiteSettings> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const nextSettings: SiteSettings = {
    ...currentSettings,
    locationPhotoUrl: DEFAULT_SITE_SETTINGS.locationPhotoUrl
  };
  await saveSiteSettingsToFirestore(nextSettings);
  return nextSettings;
}

export async function upsertAwardInFirestore(award: Award): Promise<Award> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const now = Date.now();
  const safeId = sanitizeDocId(
    award.id || `${award.conference}-${award.fullName}-${award.awardTitle}`,
    'award'
  );
  const nextAward: Award = {
    ...award,
    id: safeId,
    createdAt: award.createdAt ?? now
  };
  await setDoc(doc(db, 'awards', safeId), serializeAwardPayload(nextAward, now));
  return nextAward;
}

export async function deleteAwardFromFirestore(awardId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  await deleteDoc(doc(db, 'awards', awardId));
}

/**
 * Batch-imports award certificates to Cloud Firestore (`awards` collection),
 * guaranteeing collision-safe document IDs within the same batch.
 */
export async function importAwardsBatchToFirestore(items: Award[]): Promise<Award[]> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  if (items.length === 0) {
    const snapshot = await fetchSiteContentFromFirestore();
    return snapshot.awards;
  }

  const now = Date.now();
  const usedIds = new Set<string>();
  const normalizedItems = items.map((item, idx) => {
    const baseId = sanitizeDocId(
      item.id || `${item.conference}-${item.fullName}-${item.awardTitle}`,
      `award-${idx + 1}`
    );
    let uniqueId = baseId;
    let suffix = 2;
    while (usedIds.has(uniqueId)) {
      uniqueId = `${baseId.slice(0, 58)}-${suffix}`;
      suffix += 1;
    }
    usedIds.add(uniqueId);
    return {
      ...item,
      id: uniqueId,
      createdAt: item.createdAt ?? now
    };
  });

  const CHUNK_SIZE = 400;
  for (let i = 0; i < normalizedItems.length; i += CHUNK_SIZE) {
    const chunk = normalizedItems.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const award of chunk) {
      batch.set(doc(db, 'awards', award.id), serializeAwardPayload(award, now));
    }
    await batch.commit();
  }

  const snapshot = await fetchSiteContentFromFirestore();
  return snapshot.awards;
}

export async function saveSiteSettingsToFirestore(settings: SiteSettings): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  await setDoc(
    doc(db, 'site_settings', 'general'),
    serializeSiteSettingsPayload(settings, Date.now())
  );
}

export async function saveFaqsToFirestore(faqs: FaqItem[]): Promise<FaqItem[]> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');

  const existingSnap = await getDocs(collection(db, 'faqs'));
  const normalized: FaqItem[] = faqs.map((faq, idx) => ({
    id: sanitizeDocId(faq.id || faq.question, `faq-${idx + 1}`),
    question: faq.question.trim().slice(0, 300),
    answer: faq.answer.trim().slice(0, 2000),
    orderWeight: idx + 1
  }));
  const keepIds = new Set(normalized.map((item) => item.id));
  const now = Date.now();
  const batch = writeBatch(db);

  for (const existingDoc of existingSnap.docs) {
    if (!keepIds.has(existingDoc.id)) {
      batch.delete(existingDoc.ref);
    }
  }

  for (const faq of normalized) {
    batch.set(doc(db, 'faqs', faq.id), {
      question: faq.question,
      answer: faq.answer,
      orderWeight: faq.orderWeight ?? 1,
      updatedAt: now
    });
  }

  await batch.commit();
  return normalized;
}

export async function seedDefaultsToFirestore(): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');

  const now = Date.now();
  const batch = writeBatch(db);

  batch.set(
    doc(db, 'site_settings', 'general'),
    serializeSiteSettingsPayload(DEFAULT_SITE_SETTINGS, now)
  );
  batch.set(
    doc(db, 'administration', 'current'),
    serializeAdministrationPayload(DEFAULT_ADMINISTRATION, now)
  );

  DEFAULT_FAQS.forEach((faq, idx) => {
    batch.set(doc(db, 'faqs', faq.id), {
      question: faq.question,
      answer: faq.answer,
      orderWeight: idx + 1,
      updatedAt: now
    });
  });

  await batch.commit();
}
