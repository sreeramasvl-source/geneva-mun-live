import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import Header from './components/Header';
import Footer from './components/Footer';
import HomePage from './pages/HomePage';
import CommitteesPage from './pages/CommitteesPage';
import PrepHubPage from './pages/PrepHubPage';
import RegisterPage from './pages/RegisterPage';
import AdminPage from './pages/AdminPage';
import { DEFAULT_SITE_SETTINGS, fetchSiteSettings } from './lib/dataService';
import { logPageVisit } from './lib/analytics';
import config from './config/conferenceConfig.json';

function readLocation() {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || ''
  };
}

export default function App() {
  const [loc, setLoc] = useState(readLocation);
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    const onPopState = () => setLoc(readLocation());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Load live site flags (matrix_public, registration_open, google_form_url)
  useEffect(() => {
    let cancelled = false;
    fetchSiteSettings()
      .then((settings) => {
        if (!cancelled) setSiteSettings(settings);
      })
      .catch(() => {
        // Fallback safely to private/closed defaults from conferenceConfig.json
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const navigate = useCallback((to) => {
    window.history.pushState({}, '', to);
    setLoc(readLocation());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const replaceQuery = useCallback((to) => {
    window.history.replaceState({}, '', to);
    setLoc(readLocation());
  }, []);

  const handleSettingsUpdated = useCallback((nextSettings) => {
    setSiteSettings((prev) => ({ ...prev, ...nextSettings }));
  }, []);

  const queryParams = useMemo(() => new URLSearchParams(loc.search), [loc.search]);
  const path = loc.pathname.replace(/\/+$/, '') || '/';

  // Privacy-friendly visitor analytics (skips /admin routes)
  useEffect(() => {
    if (config.features?.enableVisitorTracking !== false) {
      logPageVisit(path, true);
    }
  }, [path]);

  let content = null;
  if (path === '/committees') {
    content = <CommitteesPage onNavigate={navigate} siteSettings={siteSettings} />;
  } else if (path === '/prep-hub') {
    content = (
      <PrepHubPage
        queryParams={queryParams}
        onReplaceQuery={replaceQuery}
        onNavigate={navigate}
        siteSettings={siteSettings}
      />
    );
  } else if (path === '/register') {
    content = (
      <RegisterPage
        queryParams={queryParams}
        onNavigate={navigate}
        siteSettings={siteSettings}
      />
    );
  } else if (path === '/admin') {
    content = (
      <AdminPage
        siteSettings={siteSettings}
        onSettingsUpdated={handleSettingsUpdated}
        onNavigate={navigate}
      />
    );
  } else {
    content = <HomePage onNavigate={navigate} siteSettings={siteSettings} />;
  }

  return (
    <div className="page-shell">
      <Header currentPath={path} onNavigate={navigate} siteSettings={siteSettings} />
      <main className="page-main">{content}</main>
      <Footer onNavigate={navigate} siteSettings={siteSettings} />
      <Analytics />
    </div>
  );
}
