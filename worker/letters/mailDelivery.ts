import { LETTER_TYPES, formatNeededByDateForEmail } from '../../src/lib/lettersModel';
import type { LetterType } from '../../src/types/domain';
import { getAdminEmail, uint8ArrayToBase64, uint8ArrayToBase64Url } from './firestoreRest';
import type { LettersWorkerEnv } from './types';

export function hasGoogleOAuthConfig(env: LettersWorkerEnv | undefined): boolean {
  return Boolean(
    env?.GOOGLE_CLIENT_ID?.trim() &&
      env?.GOOGLE_CLIENT_SECRET?.trim() &&
      env?.GOOGLE_REFRESH_TOKEN?.trim()
  );
}

export async function exchangeGoogleAccessToken(env: LettersWorkerEnv): Promise<string> {
  const form = new URLSearchParams();
  form.set('client_id', env.GOOGLE_CLIENT_ID!.trim());
  form.set('client_secret', env.GOOGLE_CLIENT_SECRET!.trim());
  form.set('refresh_token', env.GOOGLE_REFRESH_TOKEN!.trim());
  form.set('grant_type', 'refresh_token');

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: form,
    signal: AbortSignal.timeout(8000)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Google OAuth token refresh failed (${res.status}): ${errText}`);
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Google OAuth response omitted access_token.');
  }
  return data.access_token;
}

function encodeRfc2047Subject(subject: string): string {
  if (/^[\x20-\x7e]*$/.test(subject)) {
    return subject;
  }
  const utf8 = new TextEncoder().encode(subject);
  return `=?UTF-8?B?${uint8ArrayToBase64(utf8)}?=`;
}

function wrapBase6476(b64: string): string {
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 76) {
    lines.push(b64.slice(i, i + 76));
  }
  return lines.join('\r\n');
}

async function sendGmailMessage(
  accessToken: string,
  options: {
    to: string;
    subject: string;
    bodyText: string;
    attachment?: { fileName: string; pdfBytes: Uint8Array };
  }
): Promise<void> {
  let rawMime: string;
  const safeTo = options.to.replace(/[\r\n]+/g, '').trim();
  if (!safeTo || !safeTo.includes('@')) {
    throw new Error('Invalid recipient email address for Gmail delivery.');
  }
  const safeSubject = options.subject.replace(/[\r\n]+/g, ' ').trim();
  const headers = [
    `To: ${safeTo}`,
    `Subject: ${encodeRfc2047Subject(safeSubject)}`,
    'MIME-Version: 1.0'
  ];

  if (!options.attachment) {
    rawMime = [
      ...headers,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      options.bodyText
    ].join('\r\n');
  } else {
    const boundary = `gmunc_mix_${crypto.randomUUID().replace(/-/g, '')}`;
    const safeFileName = options.attachment.fileName.replace(/["\r\n]/g, '');
    const pdfB64 = wrapBase6476(uint8ArrayToBase64(options.attachment.pdfBytes));
    rawMime = [
      ...headers,
      `Content-Type: multipart/mixed; boundary="${boundary}"`,
      '',
      `--${boundary}`,
      'Content-Type: text/plain; charset="UTF-8"',
      'Content-Transfer-Encoding: 8bit',
      '',
      options.bodyText,
      '',
      `--${boundary}`,
      `Content-Type: application/pdf; name="${safeFileName}"`,
      `Content-Disposition: attachment; filename="${safeFileName}"`,
      'Content-Transfer-Encoding: base64',
      '',
      pdfB64,
      `--${boundary}--`
    ].join('\r\n');
  }

  const rawEncoded = uint8ArrayToBase64Url(new TextEncoder().encode(rawMime));
  const res = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ raw: rawEncoded }),
    signal: AbortSignal.timeout(15000)
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gmail API send failed (${res.status}): ${errText}`);
  }
}

export async function sendSubmissionAlertEmail(
  env: LettersWorkerEnv,
  params: {
    origin: string;
    requestId: string;
    letterType: LetterType;
    nama: string;
    nim: string;
    programStudi: string;
    requesterEmail: string;
    neededByDate?: string;
  }
): Promise<void> {
  const accessToken = await exchangeGoogleAccessToken(env);
  const letterLabel = LETTER_TYPES[params.letterType].label;
  await sendGmailMessage(accessToken, {
    to: getAdminEmail(env),
    subject: `[GMUNC Letter Request] ${letterLabel} — ${params.nama} (${params.nim})`,
    bodyText: [
      'A new official GMUNC ITB letter request has been submitted:',
      '',
      `Type: ${letterLabel}`,
      `Requester: ${params.nama} (${params.nim})`,
      `Program Studi: ${params.programStudi}`,
      `Recipient Email: ${params.requesterEmail}`,
      `Needed By: ${formatNeededByDateForEmail(params.neededByDate)}`,
      `Request ID: ${params.requestId}`,
      '',
      `Review & Approve: ${params.origin}/letters/review?id=${encodeURIComponent(params.requestId)}`
    ].join('\n')
  });
}

export async function sendApprovedLetterEmail(
  accessToken: string,
  params: {
    to: string;
    nama: string;
    letterType: LetterType;
    letterNumber: string;
    pdfFileName: string;
    pdfBytes: Uint8Array;
  }
): Promise<void> {
  const letterLabel = LETTER_TYPES[params.letterType].label;
  await sendGmailMessage(accessToken, {
    to: params.to,
    subject: `[GMUNC ITB] ${letterLabel} — No. ${params.letterNumber}`,
    bodyText: [
      `Halo ${params.nama},`,
      '',
      `Permohonan ${letterLabel} Anda telah disetujui dan diterbitkan dengan nomor surat:`,
      `No: ${params.letterNumber}`,
      '',
      'File PDF resmi terlampir pada email ini.',
      '',
      'Hormat kami,',
      'Ganesha Model United Nations Club (GMUNC ITB)'
    ].join('\n'),
    attachment: {
      fileName: params.pdfFileName,
      pdfBytes: params.pdfBytes
    }
  });
}

export async function sendRejectedLetterEmail(
  env: LettersWorkerEnv,
  params: {
    to: string;
    nama: string;
    letterType: LetterType;
    reason: string;
  }
): Promise<void> {
  const accessToken = await exchangeGoogleAccessToken(env);
  const letterLabel = LETTER_TYPES[params.letterType].label;
  await sendGmailMessage(accessToken, {
    to: params.to,
    subject: `[GMUNC ITB] Pembaruan Permohonan ${letterLabel}`,
    bodyText: [
      `Halo ${params.nama},`,
      '',
      `Permohonan ${letterLabel} Anda belum dapat disetujui saat ini.`,
      params.reason
        ? `Catatan Admin: ${params.reason}`
        : 'Silakan perbaiki detail permohonan dan ajukan ulang melalui website GMUNC ITB.',
      '',
      'Terima kasih,',
      'Ganesha Model United Nations Club (GMUNC ITB)'
    ].join('\n')
  });
}
