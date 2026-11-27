import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch
} from 'firebase/firestore';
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
  SiteContentSnapshot,
  SiteSettings
} from '../types/domain';

export function sortAwardsNewestFirst(awards: Award[]): Award[] {
  return [...awards].sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    const dateCompare = (b.eventDate || '').localeCompare(a.eventDate || '');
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

export function getFeaturedAwards(limit = 3): Award[] {
  return getAwards()
    .filter((award) => award.featured)
    .slice(0, limit);
}

export function getFaqItems(): FaqItem[] {
  return DEFAULT_FAQS;
}

export function filterAwards(awards: Award[], criteria: AwardFilterCriteria): Award[] {
  const query = (criteria.query ?? '').trim().toLowerCase();
  const rank = criteria.rank && criteria.rank !== 'ALL' ? criteria.rank.toLowerCase() : '';

  return awards.filter((award) => {
    if (criteria.year && criteria.year !== 'ALL' && award.year !== criteria.year) {
      return false;
    }
    if (criteria.scope && criteria.scope !== 'ALL' && award.scope !== criteria.scope) {
      return false;
    }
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
      award.conference,
      award.council,
      String(award.year)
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
  return {
    fullName: award.fullName.trim().slice(0, 160),
    delegates: (cleanDelegates.length > 0 ? cleanDelegates : [award.fullName.trim()]).slice(0, 10),
    awardTitle: award.awardTitle.trim().slice(0, 100),
    countryOrRole: award.countryOrRole.trim().slice(0, 120),
    conference: award.conference.trim().slice(0, 160),
    year: Math.trunc(Number(award.year) || new Date().getFullYear()),
    eventDate: (award.eventDate || `${award.year}-01`).trim().slice(0, 20),
    council: award.council.trim().slice(0, 160),
    scope: award.scope === 'National' ? 'National' : 'International',
    featured: Boolean(award.featured),
    orderWeight: Number.isFinite(award.orderWeight) ? award.orderWeight : 10,
    createdAt: typeof award.createdAt === 'number' ? award.createdAt : now,
    updatedAt: now
  };
}

function serializeAdministrationPayload(profile: CabinetProfile, now: number) {
  const storedPhotoUrl = profile.groupPhotoUrl.startsWith('data:')
    ? CABINET_MEDIA_REF
    : profile.groupPhotoUrl.trim().slice(0, 2048) || DEFAULT_ADMINISTRATION.groupPhotoUrl;

  return {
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
}

export function serializeSiteSettingsPayload(settings: SiteSettings, now: number) {
  return {
    heroTitle: settings.heroTitle.trim().slice(0, 200),
    heroSubtitle: settings.heroSubtitle.trim().slice(0, 200),
    locationName: settings.locationName.trim().slice(0, 200),
    universityFullName: settings.universityFullName.trim().slice(0, 200),
    locationAddress: settings.locationAddress.trim().slice(0, 1500),
    locationCoordinates: settings.locationCoordinates.trim().slice(0, 200),
    locationMapUrl: settings.locationMapUrl.trim().slice(0, 1000),
    secretariatLabel: settings.secretariatLabel.trim().slice(0, 200),
    contactEmail: settings.contactEmail.trim().slice(0, 200),
    b2oSummary: settings.b2oSummary.trim().slice(0, 1500),
    instagramFeedUrl: (settings.instagramFeedUrl ?? '').trim().slice(0, 300),
    socialLinks: {
      instagram: settings.socialLinks.instagram.trim().slice(0, 500),
      linkedin: settings.socialLinks.linkedin.trim().slice(0, 500)
    },
    memberGatewayLinks: settings.memberGatewayLinks.slice(0, 12).map((item, idx) => ({
      id: sanitizeDocId(item.id || item.label || `link-${idx + 1}`, 'gateway'),
      label: item.label.trim().slice(0, 120),
      url: item.url.trim().slice(0, 500),
      description: item.description.trim().slice(0, 300)
    })),
    updatedAt: now
  };
}

export function hydrateSiteSettings(data: Partial<SiteSettings>): SiteSettings {
  return {
    ...DEFAULT_SITE_SETTINGS,
    ...data,
    instagramFeedUrl:
      typeof data.instagramFeedUrl === 'string'
        ? data.instagramFeedUrl.trim().slice(0, 300)
        : (DEFAULT_SITE_SETTINGS.instagramFeedUrl ?? ''),
    socialLinks: {
      ...DEFAULT_SITE_SETTINGS.socialLinks,
      ...(data.socialLinks ?? {})
    },
    memberGatewayLinks: Array.isArray(data.memberGatewayLinks)
      ? data.memberGatewayLinks
      : DEFAULT_SITE_SETTINGS.memberGatewayLinks
  };
}

/**
 * Hydrates public website content from Cloud Firestore (Spark Free Tier).
 * Resolves `site_media/cabinet_current` when the cabinet portrait is stored in Firestore,
 * and falls back cleanly to verified evergreen defaults for any unseeded collection.
 */
export async function fetchSiteContentFromFirestore(): Promise<SiteContentSnapshot> {
  const db = getFirebaseDb();
  if (!db) {
    return {
      settings: DEFAULT_SITE_SETTINGS,
      administration: DEFAULT_ADMINISTRATION,
      awards: getAwards(),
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

    administration = {
      ...DEFAULT_ADMINISTRATION,
      ...data,
      groupPhotoUrl: resolvedPhotoUrl,
      pillars: Array.isArray(data.pillars) && data.pillars.length > 0 ? data.pillars : DEFAULT_ADMINISTRATION.pillars
    };
  }

  let awards = getAwards();
  if (!awardsSnap.empty) {
    hasFirestoreDocs = true;
    const remoteAwards: Award[] = awardsSnap.docs.map((item) => {
      const data = item.data() as Partial<Award>;
      return {
        id: item.id,
        fullName: data.fullName ?? 'Delegate Name',
        delegates: Array.isArray(data.delegates) ? data.delegates : [data.fullName ?? 'Delegate Name'],
        awardTitle: data.awardTitle ?? 'Delegate Award',
        countryOrRole: data.countryOrRole ?? '',
        conference: data.conference ?? '',
        year: typeof data.year === 'number' ? data.year : new Date().getFullYear(),
        eventDate: data.eventDate ?? '',
        council: data.council ?? '',
        scope: data.scope === 'National' ? 'National' : 'International',
        featured: Boolean(data.featured),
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

export async function resetCabinetPhotoToDefault(currentProfile: CabinetProfile): Promise<CabinetProfile> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const nextProfile: CabinetProfile = {
    ...currentProfile,
    groupPhotoUrl: DEFAULT_ADMINISTRATION.groupPhotoUrl
  };
  await saveAdministrationToFirestore(nextProfile);
  return nextProfile;
}

export async function upsertAwardInFirestore(award: Award): Promise<Award> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  const now = Date.now();
  const safeId = sanitizeDocId(award.id || `${award.conference}-${award.fullName}`, 'award');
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

export async function saveSiteSettingsToFirestore(settings: SiteSettings): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error('Firebase is not configured in this environment.');
  await setDoc(doc(db, 'site_settings', 'general'), serializeSiteSettingsPayload(settings, Date.now()));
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

  batch.set(doc(db, 'site_settings', 'general'), serializeSiteSettingsPayload(DEFAULT_SITE_SETTINGS, now));
  batch.set(
    doc(db, 'administration', 'current'),
    serializeAdministrationPayload(DEFAULT_ADMINISTRATION, now)
  );

  for (const award of DEFAULT_AWARDS) {
    batch.set(doc(db, 'awards', award.id), serializeAwardPayload(award, now));
  }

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
