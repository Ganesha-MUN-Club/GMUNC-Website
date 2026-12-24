export interface Award {
  id: string;
  fullName: string;
  delegates: string[];
  awardTitle: string;
  countryOrRole: string;
  council: string;
  conference: string;
  year: number;
  eventDate: string;
  orderWeight: number;
  createdAt?: number;
}

export interface AwardFilterCriteria {
  query?: string;
  rank?: string;
}

export interface PillarItem {
  number: string;
  title: string;
  description: string;
}

export interface PastCabinetEntry {
  id: string;
  tenureLabel: string;
  headline: string;
  summary: string;
  groupPhotoUrl: string;
  pillars?: PillarItem[];
}

export interface CabinetProfile {
  tenureLabel: string;
  headline: string;
  summary: string;
  groupPhotoUrl: string;
  pillars: PillarItem[];
  pastCabinets?: PastCabinetEntry[];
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
  locationPhotoUrl?: string;
  locationCaption?: string;
  secretariatLabel: string;
  contactEmail: string;
  b2oSummary: string;
  instagramFeedUrl?: string;
  instagramPostLimit?: 6 | 12;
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
  questionId?: string;
  answerId?: string;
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

export type LetterType = 'aktif' | 'skpi' | 'izin';
export type LetterStatus = 'pending' | 'approved' | 'rejected';

export interface LetterSettingsConfig {
  secgenName: string;
  secgenNim: string;
  kadivAcadsName: string;
  kadivAcadsNim: string;
  secgenSignatureMediaId: string;
  kadivAcadsSignatureMediaId: string;
  stampMediaId: string;
  templateDocIdAktif: string;
  templateDocIdSkpi: string;
  templateDocIdIzin: string;
  driveFolderId: string;
  lastIssuedNumberFloor: number;
  updatedAt?: number;
}

export interface LetterRequest {
  id: string;
  letterType: LetterType;
  status: LetterStatus;
  requesterEmail: string;
  nama: string;
  nim: string;
  fakultas: string;
  programStudi: string;
  roles: string[];
  tujuanSurat: string;
  namaKompetisi: string;
  tanggalKompetisi: string;
  namaKegiatanIzin: string;
  tanggalKegiatanIzin: string;
  attachmentCount: number;
  attachmentMimeType: string;
  attachmentFileName: string;
  letterNumber: string;
  driveFileId: string;
  driveWebViewLink: string;
  rejectionReason: string;
  createdAt: number;
  updatedAt: number;
  approvedAt?: number;
  rejectedAt?: number;
}

export interface LetterAttachmentInput {
  fileName: string;
  mimeType: 'application/pdf' | 'image/png' | 'image/jpeg';
  base64Data: string;
}

export interface LetterSubmissionInput {
  letterType: LetterType;
  requesterEmail: string;
  nama: string;
  nim: string;
  fakultas: string;
  programStudi: string;
  roles: string[];
  tujuanSurat: string;
  namaKompetisi: string;
  tanggalKompetisi: string;
  namaKegiatanIzin: string;
  tanggalKegiatanIzin: string;
  neededByDate?: string;
  attachment?: LetterAttachmentInput | null;
  turnstileToken?: string;
}
