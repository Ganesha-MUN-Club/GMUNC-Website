import { describe, expect, it } from 'vitest';
import {
  DEFAULT_LETTER_SETTINGS,
  buildLetterPdfFileName,
  buildPlaceholderMap,
  cleanRoleList,
  extractGoogleResourceId,
  formatIndonesianDate,
  formatLampiranLabel,
  formatLetterNumber,
  formatNeededByDateForEmail,
  formatNumberedRoles,
  toRomanMonth,
  validateLetterSubmission
} from '../../src/lib/lettersModel';

describe('lettersModel', () => {
  it('formats EXT letter numbers with Roman month in Jakarta time starting at 246', () => {
    expect(toRomanMonth(11)).toBe('XI');
    const novDate = new Date('2026-11-27T10:00:00Z');
    expect(formatLetterNumber(246, novDate)).toBe('246/XI/EXT/GMUNC/2026');
    expect(formatIndonesianDate(novDate)).toBe('27 November 2026');

    // UTC+7 rollover from Nov 30 18:00 UTC -> Dec 1 01:00 WIB
    const rolloverDate = new Date('2026-11-30T18:00:00Z');
    expect(formatLetterNumber(247, rolloverDate)).toBe('247/XII/EXT/GMUNC/2026');
    expect(formatIndonesianDate(rolloverDate)).toBe('1 Desember 2026');
  });

  it('formats Lampiran labels accurately', () => {
    expect(formatLampiranLabel(0)).toBe('-');
    expect(formatLampiranLabel(1)).toBe('1 (Satu) Lembar');
    expect(formatLampiranLabel(2)).toBe('2 (Dua) Lembar');
  });

  it('strips accidental user prefixes and builds a clean 1, 2, 3 numbered list without a table', () => {
    const cleaned = cleanRoleList([
      '1. Staff of External Relations (2025/2026)',
      '2) Delegate at JMUN 2026',
      '- Director of Academics',
      '   '
    ]);
    expect(cleaned).toEqual([
      'Staff of External Relations (2025/2026)',
      'Delegate at JMUN 2026',
      'Director of Academics'
    ]);
    expect(formatNumberedRoles(cleaned)).toBe(
      '1. Staff of External Relations (2025/2026)\n2. Delegate at JMUN 2026\n3. Director of Academics'
    );
  });

  it('extracts Google Docs and Drive folder IDs from full URLs and raw IDs', () => {
    expect(
      extractGoogleResourceId(
        'https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWxYz123456/edit?usp=sharing'
      )
    ).toBe('1AbCdEfGhIjKlMnOpQrStUvWxYz123456');

    expect(
      extractGoogleResourceId('https://drive.google.com/drive/folders/0BxYz987654321AbCdEf')
    ).toBe('0BxYz987654321AbCdEf');

    expect(extractGoogleResourceId('1AbCdEfGhIjKlMnOpQrStUvWxYz123456')).toBe(
      '1AbCdEfGhIjKlMnOpQrStUvWxYz123456'
    );
  });

  it('builds complete placeholder maps including editable SecGen & Kadiv Academics details', () => {
    const settings = {
      ...DEFAULT_LETTER_SETTINGS,
      secgenName: 'Budi Santoso',
      secgenNim: '18225001',
      kadivAcadsName: 'Rina Wijaya',
      kadivAcadsNim: '13425002'
    };

    const aktifMap = buildPlaceholderMap(
      {
        letterType: 'aktif',
        nama: 'Nadia Putri',
        nim: '18224010',
        fakultas: 'STEI-K',
        programStudi: 'Sistem dan Teknologi Informasi',
        roles: ['Staff of Research', 'Delegate of ALSA MUN'],
        tujuanSurat: '',
        namaKompetisi: '',
        tanggalKompetisi: '',
        namaKegiatanIzin: '',
        tanggalKegiatanIzin: ''
      },
      settings,
      {
        letterNumber: '246/XI/EXT/GMUNC/2026',
        tanggalSurat: '27 November 2026',
        lampiranLabel: '-'
      }
    );

    expect(aktifMap['{{nomor_surat}}']).toBe('246/XI/EXT/GMUNC/2026');
    expect(aktifMap['{{daftar_peran}}']).toBe('1. Staff of Research\n2. Delegate of ALSA MUN');
    expect(aktifMap['{{nama_secgen}}']).toBe('Budi Santoso');
    expect(aktifMap['{{nim_secgen}}']).toBe('18225001');

    const izinMap = buildPlaceholderMap(
      {
        letterType: 'izin',
        nama: 'Kazio Raban',
        nim: '15025131',
        fakultas: '',
        programStudi: 'Teknik Sipil',
        roles: [],
        tujuanSurat: 'Panitia HMS ITB',
        namaKompetisi: 'JMUN 2026',
        tanggalKompetisi: '21 Agustus 2026 - 23 Agustus 2026',
        namaKegiatanIzin: 'day 2 kaderisasi',
        tanggalKegiatanIzin: '23 Agustus 2026'
      },
      settings,
      {
        letterNumber: '247/XI/EXT/GMUNC/2026',
        tanggalSurat: '27 November 2026',
        lampiranLabel: '1 (Satu) Lembar'
      }
    );

    expect(izinMap['{{lampiran}}']).toBe('1 (Satu) Lembar');
    expect(izinMap['{{nama_kadiv_acads}}']).toBe('Rina Wijaya');
    expect(izinMap['{{nim_kadiv_acads}}']).toBe('13425002');
    expect(izinMap['{{nama_secgen}}']).toBe('Budi Santoso');
  });

  it('validates submission requirements cleanly', () => {
    expect(
      validateLetterSubmission({
        letterType: 'aktif',
        requesterEmail: 'invalid-email',
        nama: 'Nadia',
        nim: '18224010',
        fakultas: 'STEI-K',
        programStudi: 'STI',
        roles: ['Staff'],
        tujuanSurat: '',
        namaKompetisi: '',
        tanggalKompetisi: '',
        namaKegiatanIzin: '',
        tanggalKegiatanIzin: ''
      }).ok
    ).toBe(false);

    expect(
      validateLetterSubmission({
        letterType: 'izin',
        requesterEmail: 'member@mahasiswa.itb.ac.id',
        nama: 'Kazio',
        nim: '15025131',
        fakultas: '',
        programStudi: 'Teknik Sipil',
        roles: [],
        tujuanSurat: 'Panitia HMS ITB',
        namaKompetisi: 'JMUN 2026',
        tanggalKompetisi: '21 Agustus 2026',
        namaKegiatanIzin: 'Kaderisasi',
        tanggalKegiatanIzin: '23 Agustus 2026'
      }).ok
    ).toBe(true);

    expect(
      buildLetterPdfFileName({ letterType: 'skpi', nama: 'Nadia Putri!' }, '246/XI/EXT/GMUNC/2026')
    ).toBe('246_Surat_SKPI_Nadia_Putri.pdf');

    expect(formatNeededByDateForEmail('')).toBe('Not specified');
    expect(formatNeededByDateForEmail('2026-12-05')).toBe('5 Desember 2026 (2026-12-05)');
    expect(
      validateLetterSubmission({
        letterType: 'aktif',
        requesterEmail: 'name@gmail.com',
        nama: 'Budi Santoso',
        nim: '15025131',
        fakultas: 'FTSL',
        programStudi: 'Teknik Sipil',
        roles: ['Staf External Relations GMUNC ITB'],
        tujuanSurat: '',
        namaKompetisi: '',
        tanggalKompetisi: '',
        namaKegiatanIzin: '',
        tanggalKegiatanIzin: '',
        neededByDate: 'not-a-date'
      }).ok
    ).toBe(false);
  });
});
