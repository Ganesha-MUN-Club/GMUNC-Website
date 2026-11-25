import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PageShell } from './components/layout/PageShell';
import { AuthProvider } from './context/AuthContext';
import { SiteContentProvider } from './context/SiteContentContext';
import { AdminPage } from './features/admin/AdminPage';
import { AwardsPage } from './features/awards/AwardsPage';
import { ContactPage } from './features/contact/ContactPage';
import { LettersPage } from './features/letters/LettersPage';
import { HomePage } from './pages/HomePage';

export function App() {
  return (
    <AuthProvider>
      <SiteContentProvider>
        <BrowserRouter>
          <PageShell>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/awards" element={<AwardsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/letters" element={<LettersPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PageShell>
        </BrowserRouter>
      </SiteContentProvider>
    </AuthProvider>
  );
}
