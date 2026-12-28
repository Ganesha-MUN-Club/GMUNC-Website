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
    <div className="page-canvas min-h-[60vh] py-12 md:py-16" aria-busy="true" aria-label="Loading page">
      <div className="page-container">
        <div className="h-8 w-56 animate-pulse rounded-[6px] bg-navy/10" />
        <div className="mt-4 h-4 w-full max-w-2xl animate-pulse rounded-[6px] bg-navy/8" />
        <div className="mt-2 h-4 w-3/4 max-w-xl animate-pulse rounded-[6px] bg-navy/8" />
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="h-44 animate-pulse rounded-[6px] bg-navy/6 ring-1 ring-navy/8" />
          <div className="h-44 animate-pulse rounded-[6px] bg-navy/6 ring-1 ring-navy/8" />
          <div className="h-44 animate-pulse rounded-[6px] bg-navy/6 ring-1 ring-navy/8" />
        </div>
      </div>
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
