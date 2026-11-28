import type {
  LetterRequest,
  LetterSettingsConfig,
  LetterSubmissionInput,
  LetterType
} from '../types/domain';

export const LETTER_SIGNATORY_MEDIA_IDS = {
  secgen: 'letter_sig_secgen',
  kadivAcads: 'letter_sig_kadiv_acads',
  stamp: 'letter_stamp_gmunc'
} as const;

export const DEFAULT_LETTER_SETTINGS: LetterSettingsConfig = {
  secgenName: 'Christian Wilfredo Pakpahan',
  secgenNim: '18224038',
  kadivAcadsName: 'Samuel Lorenzo Simanjuntak',
  kadivAcadsNim: '13424084',
  secgenSignatureMediaId: '',
  kadivAcadsSignatureMediaId: '',
  stampMediaId: '',
  templateDocIdAktif: '',
  templateDocIdSkpi: '',
  templateDocIdIzin: '',
  driveFolderId: '',
  lastIssuedNumberFloor: 245
};

export interface LetterTypeMetadata {
  id: LetterType;
  label: string;
  shortLabel: string;
  perihal: string;
  description: string;
  requiresFacultyAndRoles: boolean;
  requiresPermitDetails: boolean;
}

export const LETTER_TYPES: Record<LetterType, LetterTypeMetadata> = {
  aktif: {
    id: 'aktif',
    label: 'Surat Keterangan Aktif Organisasi',
    shortLabel: 'Aktif Organisasi',
    perihal: 'Surat Keterangan Aktif Organisasi',
    description:
      'Official confirmation of active GMUNC ITB membership addressed to Direktorat Kemahasiswaan ITB, listing your current and past club roles.',
    requiresFacultyAndRoles: true,
    requiresPermitDetails: false
  },
  skpi: {
    id: 'skpi',
    label: 'Surat Keterangan Pendamping Ijazah (SKPI)',
    shortLabel: 'SKPI',
    perihal: 'Surat Keterangan Pendamping Ijazah',
    description:
      'Official SKPI verification letter for graduation portfolio credit detailing your current and past GMUNC ITB positions.',
    requiresFacultyAndRoles: true,
    requiresPermitDetails: false
  },
  izin: {
    id: 'izin',
    label: 'Surat Permohonan Izin Tidak Mengikuti Kegiatan',
    shortLabel: 'Surat Izin Kegiatan',
    perihal: 'Surat Permohonan Izin Tidak Mengikuti Kegiatan',
    description:
      'Academic or organizational dispensation letter signed by Kadiv Academics and the Secretary General for official MUN delegate duties, with optional Lampiran rundown.',
    requiresFacultyAndRoles: false,
    requiresPermitDetails: true
  }
};

const ROMAN_MONTHS = [
  'I',
  'II',
  'III',
  'IV',
  'V',
  'VI',
  'VII',
  'VIII',
  'IX',
  'X',
  'XI',
  'XII'
] as const;

const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember'
] as const;

const SMALL_COUNT_WORDS: Record<number, string> = {
  1: 'Satu',
  2: 'Dua',
  3: 'Tiga',
  4: 'Empat',
  5: 'Lima',
  6: 'Enam',
  7: 'Tujuh',
  8: 'Delapan',
  9: 'Sembilan',
  10: 'Sepuluh'
};

/**
 * Extracts day, month (1-12), and 4-digit year in Asia/Jakarta (UTC+7)
 * cleanly across browsers and Cloudflare Workers without relying on ICU locale quirks.
 */
export function getJakartaDateParts(date: Date = new Date()): {
  day: number;
  month: number;
  year: number;
} {
  const jakartaMs = date.getTime() + 7 * 60 * 60 * 1000;
  const shifted = new Date(jakartaMs);
  return {
    day: shifted.getUTCDate(),
    month: shifted.getUTCMonth() + 1,
    year: shifted.getUTCFullYear()
  };
}

export function toRomanMonth(month1To12: number): string {
  const clamped = Math.trunc(month1To12);
  if (clamped < 1 || clamped > 12) {
    throw new RangeError(`Expected month between 1 and 12, received ${month1To12}`);
  }
  return ROMAN_MONTHS[clamped - 1];
}

/** Formats external letter numbers strictly as [Num]/[Month]/EXT/GMUNC/[YEAR]. */
export function formatLetterNumber(seq: number, date: Date = new Date()): string {
  const cleanSeq = Math.max(1, Math.trunc(seq));
  const { month, year } = getJakartaDateParts(date);
  return `${cleanSeq}/${toRomanMonth(month)}/EXT/GMUNC/${year}`;
}

export function formatIndonesianDate(date: Date = new Date()): string {
  const { day, month, year } = getJakartaDateParts(date);
  return `${day} ${INDONESIAN_MONTHS[month - 1]} ${year}`;
}

const ISO_DATE_RE = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/**
 * Formats optional requester Needed By date for the admin notification email only.
 * Never passed into Google Docs placeholders or printed onto issued letters.
 */
export function formatNeededByDateForEmail(raw?: string): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    return 'Not specified';
  }
  const match = ISO_DATE_RE.exec(trimmed);
  if (!match) {
    return trimmed.slice(0, 40);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return `${day} ${INDONESIAN_MONTHS[month - 1]} ${year} (${trimmed})`;
}

export function formatLampiranLabel(pageCount: number): string {
  const count = Math.max(0, Math.trunc(pageCount));
  if (count === 0) {
    return '-';
  }
  const word = SMALL_COUNT_WORDS[count];
  return word ? `${count} (${word}) Lembar` : `${count} Lembar`;
}

/** Strips any user-typed "1.", "2)", "-", or bullet prefix so role items never double-number. */
export function cleanRoleLine(raw: string): string {
  return raw
    .replace(/^\s*(?:\d+\s*[.):-]\s*|[-*•]\s+)/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function cleanRoleList(roles: readonly string[]): string[] {
  return roles.map(cleanRoleLine).filter(Boolean).slice(0, 20);
}

export function formatNumberedRoles(roles: readonly string[]): string {
  const cleaned = cleanRoleList(roles);
  return cleaned.map((item, idx) => `${idx + 1}. ${item}`).join('\n');
}

/** Extracts a bare Google Docs/Drive resource ID from either a full URL or raw ID string. */
export function extractGoogleResourceId(rawUrlOrId: string): string {
  const trimmed = (rawUrlOrId ?? '').trim();
  if (!trimmed) {
    return '';
  }

  const docMatch = /\/d\/([a-zA-Z0-9_-]{12,})/.exec(trimmed);
  if (docMatch?.[1]) {
    return docMatch[1];
  }

  const folderMatch = /\/folders\/([a-zA-Z0-9_-]{12,})/.exec(trimmed);
  if (folderMatch?.[1]) {
    return folderMatch[1];
  }

  const queryMatch = /[?&]id=([a-zA-Z0-9_-]{12,})/.exec(trimmed);
  if (queryMatch?.[1]) {
    return queryMatch[1];
  }

  if (/^[a-zA-Z0-9_-]{12,160}$/.test(trimmed)) {
    return trimmed;
  }

  return '';
}

export function buildLetterPdfFileName(request: Pick<LetterRequest, 'letterType' | 'nama'>, letterNumber: string): string {
  const safeSeq = letterNumber.split('/')[0]?.replace(/[^0-9]/g, '') || '000';
  const safeType =
    request.letterType === 'aktif'
      ? 'Surat_Keterangan_Aktif'
      : request.letterType === 'skpi'
        ? 'Surat_SKPI'
        : 'Surat_Izin_Kegiatan';
  const safeNama = request.nama
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'Member';
  return `${safeSeq}_${safeType}_${safeNama}.pdf`;
}

export function buildPlaceholderMap(
  request: Pick<
    LetterRequest,
    | 'letterType'
    | 'nama'
    | 'nim'
    | 'fakultas'
    | 'programStudi'
    | 'roles'
    | 'tujuanSurat'
    | 'namaKompetisi'
    | 'tanggalKompetisi'
    | 'namaKegiatanIzin'
    | 'tanggalKegiatanIzin'
  >,
  settings: LetterSettingsConfig,
  meta: {
    letterNumber: string;
    tanggalSurat: string;
    lampiranLabel: string;
  }
): Record<string, string> {
  const common: Record<string, string> = {
    '{{tanggal_surat}}': meta.tanggalSurat,
    '{{nomor_surat}}': meta.letterNumber,
    '{{nama}}': request.nama.trim(),
    '{{nim}}': request.nim.trim(),
    '{{program_studi}}': request.programStudi.trim(),
    '{{nama_secgen}}': settings.secgenName.trim(),
    '{{nim_secgen}}': settings.secgenNim.trim()
  };

  if (request.letterType === 'izin') {
    return {
      ...common,
      '{{lampiran}}': meta.lampiranLabel,
      '{{tujuan_surat}}': request.tujuanSurat.trim(),
      '{{nama_kompetisi}}': request.namaKompetisi.trim(),
      '{{tanggal_kompetisi}}': request.tanggalKompetisi.trim(),
      '{{nama_kegiatan_izin}}': request.namaKegiatanIzin.trim(),
      '{{tanggal_kegiatan_izin}}': request.tanggalKegiatanIzin.trim(),
      '{{nama_kadiv_acads}}': settings.kadivAcadsName.trim(),
      '{{nim_kadiv_acads}}': settings.kadivAcadsNim.trim()
    };
  }

  return {
    ...common,
    '{{fakultas}}': request.fakultas.trim(),
    '{{daftar_peran}}': formatNumberedRoles(request.roles)
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateLetterSubmission(
  input: LetterSubmissionInput
): { ok: true } | { ok: false; error: string } {
  if (input.letterType !== 'aktif' && input.letterType !== 'skpi' && input.letterType !== 'izin') {
    return { ok: false, error: 'Please select a valid letter type.' };
  }

  const email = input.requesterEmail.trim();
  if (!EMAIL_RE.test(email) || email.length > 160) {
    return { ok: false, error: 'Please enter a valid recipient email address.' };
  }

  const nama = input.nama.trim();
  if (!nama || nama.length > 160) {
    return { ok: false, error: 'Please enter your full name.' };
  }

  const nim = input.nim.trim();
  if (!nim || nim.length > 30) {
    return { ok: false, error: 'Please enter your ITB NIM.' };
  }

  const prodi = input.programStudi.trim();
  if (!prodi || prodi.length > 120) {
    return { ok: false, error: 'Please enter your study program (Program Studi).' };
  }

  const neededBy = (input.neededByDate ?? '').trim();
  if (neededBy && !ISO_DATE_RE.test(neededBy)) {
    return { ok: false, error: 'Please choose a valid Needed By date.' };
  }

  if (input.letterType === 'aktif' || input.letterType === 'skpi') {
    const fakultas = input.fakultas.trim();
    if (!fakultas || fakultas.length > 120) {
      return { ok: false, error: 'Please enter your faculty or school (Fakultas / Sekolah).' };
    }
    const cleanedRoles = cleanRoleList(input.roles);
    if (cleanedRoles.length === 0) {
      return { ok: false, error: 'Please add at least one current or past role in GMUNC ITB.' };
    }
  } else {
    if (!input.tujuanSurat.trim() || input.tujuanSurat.trim().length > 200) {
      return {
        ok: false,
        error: 'Please enter the recipient / organizing committee (Kepada Yth.).'
      };
    }
    if (!input.namaKompetisi.trim() || input.namaKompetisi.trim().length > 200) {
      return { ok: false, error: 'Please enter the MUN competition name.' };
    }
    if (!input.tanggalKompetisi.trim() || input.tanggalKompetisi.trim().length > 120) {
      return { ok: false, error: 'Please enter the competition date range.' };
    }
    if (!input.namaKegiatanIzin.trim() || input.namaKegiatanIzin.trim().length > 200) {
      return { ok: false, error: 'Please enter the activity/class you are seeking dispensation from.' };
    }
    if (!input.tanggalKegiatanIzin.trim() || input.tanggalKegiatanIzin.trim().length > 120) {
      return { ok: false, error: 'Please enter the date of the excused activity.' };
    }
    if (input.attachment) {
      const allowedMimes = ['application/pdf', 'image/png', 'image/jpeg'];
      if (!allowedMimes.includes(input.attachment.mimeType)) {
        return {
          ok: false,
          error: 'Attachment must be a PDF, PNG, or JPG file.'
        };
      }
      if (!input.attachment.base64Data || input.attachment.base64Data.length > 3_400_000) {
        return {
          ok: false,
          error: 'Attachment exceeds the 2.4 MB limit. Please upload a smaller PDF or compressed image.'
        };
      }
    }
  }

  return { ok: true };
}
