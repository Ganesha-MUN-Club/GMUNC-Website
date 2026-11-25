import { FileText, Mail } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

const LETTER_TEMPLATES = [
  {
    id: 'delegation-assignment',
    title: 'Delegation Assignment Letter (Surat Tugas)',
    description:
      'Official assignment verification for active GMUNC ITB delegates representing the club at national or international MUN conferences.'
  },
  {
    id: 'active-membership',
    title: 'Active Membership Certificate (Surat Keterangan Aktif)',
    description:
      'Verification of active GMUNC ITB organizational membership for academic, scholarship, or student portfolio records.'
  },
  {
    id: 'class-dispensation',
    title: 'Academic / Class Dispensation Letter',
    description:
      'Formal dispensation request addressed to faculty lecturers or program coordinators during conference travel.'
  },
  {
    id: 'external-endorsement',
    title: 'External Partnership & Endorsement Letter',
    description:
      'Institutional introduction letter for B2O sponsorships, diplomatic collaborations, and external event outreach.'
  }
];

export function LettersPage() {
  const { settings } = useSiteContent();

  return (
    <section className="bg-surface py-14">
      <div className="mx-auto max-w-[1040px] px-6">
        <div className="mb-8">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-navy" />
            Phase 4 Automation Preview
          </span>
          <h1 className="mt-2 mb-2 font-serif text-[36px] leading-tight font-medium text-ink md:text-[44px]">
            Official Letter Request Portal
          </h1>
          <p className="m-0 max-w-[64ch] text-ink-muted">
            Standardized template submission with automated Secretary review (
            <code>{settings.contactEmail}</code>) and PDF generation is scheduled for Phase 4. In the
            meantime, members can request any of the four official formats below directly via club
            email.
          </p>
        </div>

        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2">
          {LETTER_TEMPLATES.map((tpl) => (
            <div key={tpl.id} className="rounded-xl border border-border bg-white p-5">
              <div className="mb-2 flex items-center gap-2.5 text-navy">
                <FileText className="h-4 w-4 shrink-0" />
                <h2 className="m-0 text-[15px] font-bold">{tpl.title}</h2>
              </div>
              <p className="m-0 text-sm text-ink-muted">{tpl.description}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-border bg-white p-6 md:flex-row md:items-center">
          <div>
            <h3 className="m-0 font-serif text-2xl font-medium text-ink">
              Need an official letter today?
            </h3>
            <p className="mt-1 mb-0 text-sm text-ink-muted">
              Send your Full Name, NIM, Letter Type, and Event Details directly to the Club
              Secretary.
            </p>
          </div>
          <a
            href={`mailto:${settings.contactEmail}?subject=Official%20Letter%20Request%20-%20GMUNC%20ITB`}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover"
          >
            <Mail className="h-4 w-4" />
            Email Secretary
          </a>
        </div>
      </div>
    </section>
  );
}
