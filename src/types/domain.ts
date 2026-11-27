export type AwardScope = 'National' | 'International';

export interface Award {
  id: string;
  fullName: string;
  delegates: string[];
  awardTitle: string;
  countryOrRole: string;
  conference: string;
  year: number;
  eventDate: string;
  council: string;
  scope: AwardScope;
  featured: boolean;
  orderWeight: number;
  createdAt?: number;
}

export interface AwardFilterCriteria {
  query?: string;
  year?: number | 'ALL';
  rank?: string;
  scope?: AwardScope | 'ALL';
}

export interface PillarItem {
  number: string;
  title: string;
  description: string;
}

export interface CabinetProfile {
  tenureLabel: string;
  headline: string;
  summary: string;
  groupPhotoUrl: string;
  pillars: PillarItem[];
}

export interface CabinetMediaAsset {
  dataUrl: string;
  mimeType: 'image/webp' | 'image/jpeg' | 'image/png';
  width: number;
  height: number;
  byteSize: number;
  updatedAt?: number;
}

export interface MemberGatewayLink {
  id: string;
  label: string;
  url: string;
  description: string;
}

export interface SiteSettings {
  heroTitle: string;
  heroSubtitle: string;
  locationName: string;
  universityFullName: string;
  locationAddress: string;
  locationCoordinates: string;
  locationMapUrl: string;
  secretariatLabel: string;
  contactEmail: string;
  b2oSummary: string;
  instagramFeedUrl?: string;
  socialLinks: {
    instagram: string;
    linkedin: string;
  };
  memberGatewayLinks: MemberGatewayLink[];
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  orderWeight?: number;
}

export interface SiteContentSnapshot {
  settings: SiteSettings;
  administration: CabinetProfile;
  awards: Award[];
  faqs: FaqItem[];
  source: 'firestore' | 'defaults';
  hasFirestoreDocs: boolean;
}
