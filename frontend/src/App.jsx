import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { FilterProvider } from './hooks/useFilters';
import { useUrlSync } from './hooks/useUrlSync';
import ProtectedRoute from './components/ui/ProtectedRoute';
import PublicRoute from './components/ui/PublicRoute';
import Sidebar from './components/layout/Sidebar';

import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword';
import SetupPassword from './pages/SetupPassword';
import Dashboard from './pages/Dashboard';
import Channels from './pages/Channels';
import Campaigns from './pages/Campaigns';
import Traffic from './pages/Traffic';
import Funnel from './pages/Funnel';
import Cohort from './pages/Cohort';
import Products from './pages/Products';
import Import from './pages/Import';
import Segments from './pages/Segments';
import Views from './pages/Views';
import Export from './pages/Export';
import Logs from './pages/Logs';
import Settings from './pages/Settings';

// URL ↔ filtre senkronizasyonu — Router içinde çalışmalı
function UrlSyncWrapper() {
  useUrlSync();
  return null;
}

function AppLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div style={{ display: 'flex' }}>
      <UrlSyncWrapper />
      <button
        className="hamburger-btn"
        onClick={() => setMobileMenuOpen(true)}
        aria-label="Menüyü aç"
      >
        ☰
      </button>
      <div
        className={`mobile-overlay ${mobileMenuOpen ? 'visible' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />
      <main
        className="main-content"
        style={{ marginLeft: 'var(--sidebar-width, 220px)', transition: 'margin-left 0.2s ease', flex: 1, minWidth: 0 }}
      >
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  useEffect(() => {
    if (localStorage.getItem('darkMode') === 'true') {
      document.documentElement.classList.add('dark');
    }
  }, []);

  return (
    <AuthProvider>
      <NotificationProvider>
        <FilterProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
              <Route path="/forgot-password" element={<PublicRoute><ForgotPassword /></PublicRoute>} />
              <Route path="/setup-password/:token" element={<SetupPassword />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/" element={<ProtectedRoute page="dashboard"><Dashboard /></ProtectedRoute>} />
                <Route path="/channels" element={<ProtectedRoute page="channels"><Channels /></ProtectedRoute>} />
                <Route path="/campaigns" element={<ProtectedRoute page="campaigns"><Campaigns /></ProtectedRoute>} />
                <Route path="/traffic" element={<ProtectedRoute page="traffic"><Traffic /></ProtectedRoute>} />
                <Route path="/funnel" element={<ProtectedRoute page="funnel"><Funnel /></ProtectedRoute>} />
                <Route path="/cohort" element={<ProtectedRoute page="cohort"><Cohort /></ProtectedRoute>} />
                <Route path="/products" element={<ProtectedRoute page="products"><Products /></ProtectedRoute>} />
                <Route path="/import" element={<ProtectedRoute page="import"><Import /></ProtectedRoute>} />
                <Route path="/segments" element={<ProtectedRoute page="segments"><Segments /></ProtectedRoute>} />
                <Route path="/views" element={<ProtectedRoute page="views"><Views /></ProtectedRoute>} />
                <Route path="/export" element={<ProtectedRoute page="export"><Export /></ProtectedRoute>} />
                <Route path="/logs" element={<ProtectedRoute page="logs"><Logs /></ProtectedRoute>} />
                <Route path="/settings" element={<ProtectedRoute page="settings"><Settings /></ProtectedRoute>} />
              </Route>
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </FilterProvider>
      </NotificationProvider>
    </AuthProvider>
  );
}
