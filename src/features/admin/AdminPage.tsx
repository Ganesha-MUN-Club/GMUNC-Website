import { ShieldCheck } from 'lucide-react';
import { getSiteSettings } from '../../lib/contentRepo';

export function AdminPage() {
  const settings = getSiteSettings();

  return (
    <section className="flex min-h-[70vh] items-center justify-center bg-surface px-6 py-14">
      <div className="w-full max-w-[480px] rounded-2xl border border-border bg-white p-8 shadow-[0_20px_50px_-24px_rgba(17,17,20,0.2)]">
        <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
          <ShieldCheck className="h-4 w-4" />
          Google Workspace SSO
        </span>
        <h1 className="mt-2.5 mb-2 font-serif text-3xl font-medium text-ink">
          GMUNC ITB Admin Console
        </h1>
        <p className="mb-6 text-sm text-ink-muted">
          Restricted exclusively to the official Google Workspace club account{' '}
          <code className="rounded bg-surface px-1.5 py-0.5 text-navy">
            {settings.contactEmail}
          </code>
          . Firebase Authentication, Firestore Security Rules, and Cloudflare R2 media uploads will
          be connected in Phase 2.
        </p>

        <div className="mb-6 rounded-xl border border-border bg-surface p-4 text-xs text-ink-muted">
          <strong className="mb-1.5 block text-ink">Phase 2 Capabilities:</strong>
          <ul className="m-0 list-disc space-y-1 pl-4">
            <li>Update 2026/2027 administration photo &amp; cabinet text</li>
            <li>Add or remove Boilerplate MUN Award Certificates</li>
            <li>Edit campus location, contact details &amp; Member Gateway URLs</li>
          </ul>
        </div>

        <a
          href={`mailto:${settings.contactEmail}?subject=GMUNC%20Website%20Admin%20Access`}
          className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover"
        >
          Google Workspace Account: {settings.contactEmail}
        </a>
      </div>
    </section>
  );
}
