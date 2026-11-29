import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Award as AwardIcon,
  CheckCircle2,
  Database,
  FileText,
  Globe,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Users
} from 'lucide-react';
import { FeatureErrorBoundary } from '../../components/ui/FeatureErrorBoundary';
import { useAuth } from '../../context/AuthContext';
import { useSiteContent } from '../../context/SiteContentContext';
import { ADMIN_EMAIL } from '../../lib/firebase';
import { AdministrationEditorTab } from './AdministrationEditorTab';
import { AwardsManagerTab } from './AwardsManagerTab';
import { LettersManagerTab } from './LettersManagerTab';
import { SiteDetailsTab } from './SiteDetailsTab';

type AdminTab = 'administration' | 'awards' | 'letters' | 'site';

export function AdminPage() {
  const { configured, loading: authLoading, user, isAdmin, authError, signInWithGoogle, signOutAdmin } =
    useAuth();
  const {
    settings,
    administration,
    awards,
    hasFirestoreDocs,
    syncError,
    updateAdministration,
    uploadCabinetPhoto,
    restoreDefaultCabinetPhoto,
    upsertAward,
    removeAward,
    importAwardsBatch,
    updateSiteSettings,
    initializeFirestoreDefaults
  } = useSiteContent();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState<AdminTab>(
    initialTab === 'awards' || initialTab === 'letters' || initialTab === 'site'
      ? initialTab
      : 'administration'
  );
  const [seeding, setSeeding] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const param = searchParams.get('tab');
    if (
      param === 'awards' ||
      param === 'letters' ||
      param === 'site' ||
      param === 'administration'
    ) {
      setActiveTab(param);
    }
  }, [searchParams]);

  function selectTab(nextTab: AdminTab) {
    setActiveTab(nextTab);
    const nextParams = new URLSearchParams(searchParams);
    if (nextTab === 'administration') {
      nextParams.delete('tab');
    } else {
      nextParams.set('tab', nextTab);
    }
    setSearchParams(nextParams, { replace: true });
  }

  function notify(type: 'success' | 'error', message: string) {
    setNotice({ type, message });
  }

  async function handleSeedDefaults() {
    setSeeding(true);
    try {
      await initializeFirestoreDefaults();
      notify('success', 'Seeded Firestore with all initial GMUNC ITB data and awards.');
    } catch (err) {
      notify(
        'error',
        err instanceof Error ? err.message : 'Unable to seed defaults into Firestore.'
      );
    } finally {
      setSeeding(false);
    }
  }

  if (authLoading) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-surface px-6 py-14">
        <div className="rounded-2xl border border-border bg-white px-8 py-6 text-sm text-ink-muted">
          Checking Google Workspace admin session...
        </div>
      </section>
    );
  }

  if (!configured) {
    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-surface px-6 py-14">
        <div className="w-full max-w-[540px] rounded-2xl border border-border bg-white p-8 shadow-[0_20px_50px_-24px_rgba(17,17,20,0.2)]">
          <span className="inline-flex items-center gap-2 text-xs font-bold tracking-[0.12em] text-navy uppercase">
            <ShieldCheck className="h-4 w-4" />
            Firebase Spark Setup Needed
          </span>
          <h1 className="mt-2.5 mb-2 font-serif text-3xl font-medium text-ink">
            GMUNC ITB Admin Console
          </h1>
          <p className="mb-5 text-sm text-ink-muted">
            The public website is live using evergreen fallback data, and the CMS dashboard is
            ready for your Firebase Spark Free Tier project (zero credit card required). Add your
            Firebase web app credentials for{' '}
            <code className="rounded bg-surface px-1.5 py-0.5 text-navy">{ADMIN_EMAIL}</code> to
            enable Google Workspace login.
          </p>

          <div className="mb-5 rounded-xl border border-border bg-surface p-4 text-xs text-ink-muted">
            <strong className="mb-1.5 block text-ink">Required Build Environment Variables:</strong>
            <ul className="m-0 list-disc space-y-1 pl-4 font-mono text-[11px]">
              <li>VITE_FIREBASE_API_KEY</li>
              <li>VITE_FIREBASE_AUTH_DOMAIN</li>
              <li>VITE_FIREBASE_PROJECT_ID</li>
              <li>VITE_FIREBASE_APP_ID</li>
            </ul>
            <p className="mt-2.5 mb-0">
              See <code>docs/PHASE2_SETUP.md</code> for the 5-minute step-by-step setup guide.
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!isAdmin || !user) {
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
            Sign in exclusively with the verified club Google Workspace account{' '}
            <code className="rounded bg-surface px-1.5 py-0.5 text-navy">{ADMIN_EMAIL}</code> to
            manage cabinet photos, award certificates, and site links.
          </p>

          {authError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[10px] bg-navy px-5 text-sm font-semibold text-white transition hover:bg-navy-hover"
          >
            Sign in with Google Workspace
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="bg-surface py-10 md:py-12">
      <div className="mx-auto max-w-[1220px] px-6">
        {/* Top Console Header */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-border bg-white p-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.1em] text-navy uppercase">
                <ShieldCheck className="h-4 w-4" />
                Authenticated Club Admin
              </span>
            </div>
            <h1 className="mt-1.5 mb-0 font-serif text-3xl font-medium text-ink">
              GMUNC ITB Dashboard
            </h1>
            <p className="mt-1 mb-0 text-xs text-ink-muted">
              Signed in as <strong className="text-ink">{user.email}</strong>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!hasFirestoreDocs && (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void handleSeedDefaults()}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] bg-navy px-4 text-xs font-semibold text-white transition hover:bg-navy-hover disabled:opacity-50"
              >
                <Database className="h-4 w-4" />
                {seeding ? 'Seeding...' : 'Initialize Firestore with Defaults'}
              </button>
            )}
            <button
              type="button"
              onClick={() => void signOutAdmin()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-[10px] border border-border bg-white px-4 text-xs font-semibold text-ink transition hover:border-navy hover:text-navy"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>

        {(notice || syncError) && (
          <div
            role="status"
            className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
              notice?.type === 'error' || (!notice && syncError)
                ? 'border-red-200 bg-red-50 text-red-800'
                : 'border-emerald-200 bg-emerald-50 text-emerald-900'
            }`}
          >
            <span className="flex items-center gap-2">
              {notice?.type === 'error' || (!notice && syncError) ? (
                <ShieldAlert className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              {notice?.message ?? syncError}
            </span>
            {notice && (
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs font-semibold underline"
              >
                Dismiss
              </button>
            )}
          </div>
        )}

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Admin dashboard sections"
          className="mb-6 flex flex-wrap gap-2"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'administration'}
            onClick={() => selectTab('administration')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
              activeTab === 'administration'
                ? 'border-navy bg-navy text-cream'
                : 'border-border bg-white text-ink-muted hover:border-navy hover:text-navy'
            }`}
          >
            <Users className="h-4 w-4" />
            Administration &amp; Photo
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'awards'}
            onClick={() => selectTab('awards')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
              activeTab === 'awards'
                ? 'border-navy bg-navy text-cream'
                : 'border-border bg-white text-ink-muted hover:border-navy hover:text-navy'
            }`}
          >
            <AwardIcon className="h-4 w-4" />
            Awards Cabinet ({awards.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'letters'}
            onClick={() => selectTab('letters')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
              activeTab === 'letters'
                ? 'border-navy bg-navy text-cream'
                : 'border-border bg-white text-ink-muted hover:border-navy hover:text-navy'
            }`}
          >
            <FileText className="h-4 w-4" />
            Letters &amp; Signatories
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'site'}
            onClick={() => selectTab('site')}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition ${
              activeTab === 'site'
                ? 'border-navy bg-navy text-cream'
                : 'border-border bg-white text-ink-muted hover:border-navy hover:text-navy'
            }`}
          >
            <Globe className="h-4 w-4" />
            Site Details &amp; Gateway
          </button>
        </div>

        <FeatureErrorBoundary key={activeTab} featureName={`Admin Tab (${activeTab})`}>
          {activeTab === 'administration' && (
            <AdministrationEditorTab
              profile={administration}
              onSaveProfile={updateAdministration}
              onUploadPhoto={uploadCabinetPhoto}
              onRestoreDefaultPhoto={restoreDefaultCabinetPhoto}
              onNotify={notify}
            />
          )}

          {activeTab === 'awards' && (
            <AwardsManagerTab
              awards={awards}
              onSaveAward={upsertAward}
              onDeleteAward={removeAward}
              onImportBatch={importAwardsBatch}
              onNotify={notify}
            />
          )}

          {activeTab === 'letters' && <LettersManagerTab onNotify={notify} />}

          {activeTab === 'site' && (
            <SiteDetailsTab
              settings={settings}
              onSaveSettings={updateSiteSettings}
              onNotify={notify}
            />
          )}
        </FeatureErrorBoundary>
      </div>
    </section>
  );
}
