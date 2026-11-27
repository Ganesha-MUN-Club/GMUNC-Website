import { describe, expect, it } from 'vitest';
import {
  buildGmailComposeUrl,
  buildInstagramDmUrl,
  buildInstagramProfileUrl,
  buildMailtoUrl,
  extractInstagramHandle,
  normalizeInstagramProfileUrl
} from '../../src/lib/contactLinks';

describe('contactLinks', () => {
  it('normalizes handle inputs and upgrades legacy gmunc.itb references to gmunc_itb', () => {
    expect(extractInstagramHandle('https://www.instagram.com/gmunc_itb/')).toBe('gmunc_itb');
    expect(extractInstagramHandle('https://instagram.com/gmunc.itb')).toBe('gmunc_itb');
    expect(extractInstagramHandle('@gmunc_itb')).toBe('gmunc_itb');
    expect(extractInstagramHandle('https://ig.me/m/gmunc_itb')).toBe('gmunc_itb');
    expect(extractInstagramHandle('')).toBe('gmunc_itb');
  });

  it('normalizes legacy Instagram profile URLs while preserving custom future handles', () => {
    expect(normalizeInstagramProfileUrl('https://instagram.com/gmunc.itb')).toBe(
      'https://www.instagram.com/gmunc_itb/'
    );
    expect(normalizeInstagramProfileUrl('')).toBe('https://www.instagram.com/gmunc_itb/');
    expect(normalizeInstagramProfileUrl('https://www.instagram.com/gmunc_itb/')).toBe(
      'https://www.instagram.com/gmunc_itb/'
    );
  });

  it('builds Gmail compose, mailto, Instagram DM, and Instagram profile URLs cleanly', () => {
    expect(buildGmailComposeUrl('gmunc_itb@km.itb.ac.id')).toBe(
      'https://mail.google.com/mail/?view=cm&fs=1&to=gmunc_itb%40km.itb.ac.id'
    );
    expect(buildMailtoUrl('gmunc_itb@km.itb.ac.id')).toBe('mailto:gmunc_itb@km.itb.ac.id');
    expect(buildInstagramDmUrl('https://www.instagram.com/gmunc_itb/')).toBe(
      'https://ig.me/m/gmunc_itb'
    );
    expect(buildInstagramProfileUrl('gmunc_itb')).toBe('https://www.instagram.com/gmunc_itb/');
  });
});
