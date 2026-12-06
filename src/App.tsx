import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageShell } from './components/layout/PageShell';
import { FeatureErrorBoundary } from './components/ui/FeatureErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { SiteContentProvider } from './context/SiteContentContext';
import {
  loadAboutPage,
  loadAdminPage,
  loadAwardsPage,
  loadContactPage,
  loadLetterReviewPage,
  loadLettersPage
} from './lib/routePrefetch';
import { HomePage } from './pages/HomePage';

const AboutPage = lazy(loadAboutPage);
const AwardsPage = lazy(loadAwardsPage);
const ContactPage = lazy(loadContactPage);
const LettersPage = lazy(loadLettersPage);
const LetterReviewPage = lazy(loadLetterReviewPage);
const AdminPage = lazy(loadAdminPage);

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
                <Route
                  path="/"
                  element={
                    <FeatureErrorBoundary featureName="Home Page">
                      <HomePage />
                    </FeatureErrorBoundary>
                  }
                />
                <Route
                  path="/about"
                  element={
                    <FeatureErrorBoundary featureName="About Page">
                      <AboutPage />
                    </FeatureErrorBoundary>
                  }
                />
                <Route
                  path="/awards"
                  element={
                    <FeatureErrorBoundary featureName="Awards Cabinet">
                      <AwardsPage />
                    </FeatureErrorBoundary>
                  }
                />
                <Route
                  path="/contact"
                  element={
                    <FeatureErrorBoundary featureName="Contact & FAQ">
                      <ContactPage />
                    </FeatureErrorBoundary>
                  }
                />
                <Route
                  path="/letters"
                  element={
                    <FeatureErrorBoundary featureName="Letter Request Portal">
                      <LettersPage />
                    </FeatureErrorBoundary>
                  }
                />
                <Route
                  path="/letters/review"
                  element={
                    <FeatureErrorBoundary featureName="Letter Review">
                      <LetterReviewPage />
                    </FeatureErrorBoundary>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <FeatureErrorBoundary featureName="Admin Dashboard">
                      <AdminPage />
                    </FeatureErrorBoundary>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </PageShell>
        </BrowserRouter>
      </SiteContentProvider>
    </AuthProvider>
  );
}
