import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageShell } from './components/layout/PageShell';
import { AuthProvider } from './context/AuthContext';
import { SiteContentProvider } from './context/SiteContentContext';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(() =>
  import('./features/about/AboutPage').then((mod) => ({ default: mod.AboutPage }))
);
const AwardsPage = lazy(() =>
  import('./features/awards/AwardsPage').then((mod) => ({ default: mod.AwardsPage }))
);
const ContactPage = lazy(() =>
  import('./features/contact/ContactPage').then((mod) => ({ default: mod.ContactPage }))
);
const LettersPage = lazy(() =>
  import('./features/letters/LettersPage').then((mod) => ({ default: mod.LettersPage }))
);
const LetterReviewPage = lazy(() =>
  import('./features/letters/LetterReviewPage').then((mod) => ({ default: mod.LetterReviewPage }))
);
const AdminPage = lazy(() =>
  import('./features/admin/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-[52vh] items-center justify-center bg-white px-6 py-16">
      <p className="m-0 text-sm text-ink-muted">Loading page...</p>
    </div>
  );
}

export function App() {
  return (
    <AuthProvider>
      <SiteContentProvider>
        <BrowserRouter>
          <PageShell>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/awards" element={<AwardsPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/letters" element={<LettersPage />} />
                <Route path="/letters/review" element={<LetterReviewPage />} />
                <Route path="/admin" element={<AdminPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </PageShell>
        </BrowserRouter>
      </SiteContentProvider>
    </AuthProvider>
  );
}
