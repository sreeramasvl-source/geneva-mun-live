import React, { useCallback, useEffect, useState } from 'react';
import {
  LogOut,
  RefreshCw,
  ShieldCheck,
  Eye,
  EyeOff,
  FileText,
  BarChart3,
  Globe2,
  ClipboardList,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import {
  getSessionAndAdminStatus,
  signOutAdmin,
  fetchAdminAllocations,
  fetchPageVisits,
  updateSiteSettings
} from '../lib/dataService';
import AdminAuthGate from '../components/admin/AdminAuthGate';
import AdminAllocationsTab from '../components/admin/AdminAllocationsTab';
import AdminGoogleFormTab from '../components/admin/AdminGoogleFormTab';
import AdminAnalyticsTab from '../components/admin/AdminAnalyticsTab';

export default function AdminPage({ siteSettings, onSettingsUpdated, onNavigate }) {
  const [authState, setAuthState] = useState({ loading: true, session: null, isAdmin: false });
  const [tab, setTab] = useState('overview');
  const [allocations, setAllocations] = useState([]);
  const [visits, setVisits] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [togglingKey, setTogglingKey] = useState('');
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const loadDashboardData = useCallback(async () => {
    setLoadingData(true);
    try {
      const [allocRows, visitRows] = await Promise.all([
        fetchAdminAllocations(),
        fetchPageVisits(500)
      ]);
      setAllocations(allocRows);
      setVisits(visitRows);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Failed to load dashboard data.' });
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    getSessionAndAdminStatus()
      .then((res) => {
        if (!cancelled) {
          setAuthState({ loading: false, session: res.session, isAdmin: res.isAdmin });
          if (res.isAdmin) loadDashboardData();
        }
      })
      .catch(() => {
        if (!cancelled) setAuthState({ loading: false, session: null, isAdmin: false });
      });
    return () => {
      cancelled = true;
    };
  }, [loadDashboardData]);

  const handleAuthenticated = async ({ session }) => {
    setAuthState({ loading: false, session, isAdmin: true });
    await loadDashboardData();
  };

  const handleSignOut = async () => {
    await signOutAdmin();
    setAuthState({ loading: false, session: null, isAdmin: false });
    setAllocations([]);
    setVisits([]);
  };

  const handleToggle = async (field, label) => {
    setTogglingKey(field);
    setFeedback({ type: '', text: '' });
    try {
      const nextVal = !siteSettings?.[field];
      const updated = await updateSiteSettings({ [field]: nextVal });
      onSettingsUpdated(updated);
      setFeedback({
        type: 'success',
        text: `${label} switched ${nextVal ? 'ON' : 'OFF'}.`
      });
      setTimeout(() => setFeedback({ type: '', text: '' }), 3500);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not update setting.' });
    } finally {
      setTogglingKey('');
    }
  };

  const summary = {
    total: allocations.length,
    available: allocations.filter((r) => r.status === 'Available').length,
    assigned: allocations.filter((r) => r.status === 'Assigned').length,
    waitlist: allocations.filter((r) => r.status === 'Waitlist' || r.status === 'Pending').length
  };

  const byCommittee = ['DISEC', 'UNHRC', 'UNCSW', 'IP'].map((c) => {
    const rows = allocations.filter((r) => r.committee === c);
    return {
      committee: c,
      total: rows.length,
      assigned: rows.filter((r) => r.status === 'Assigned').length,
      available: rows.filter((r) => r.status === 'Available').length
    };
  });

  if (authState.loading) {
    return (
      <section className="section">
        <div className="container">
          <div className="empty-state">
            <h2 className="empty-state__title">Checking Secretariat session…</h2>
          </div>
        </div>
      </section>
    );
  }

  if (!authState.isAdmin) {
    return (
      <div>
        <section className="page-header">
          <div className="container">
            <span className="plate-label">
              Secretariat &middot; <span className="plate-label__num">Developer Access</span>
            </span>
            <h1 className="page-header__title">Admin Dashboard</h1>
            <p className="page-header__subtitle">
              Manage country allocations, toggle public visibility of the Country Matrix and
              Registration page, sync Google Form responses, and review visitor analytics.
            </p>
          </div>
        </section>
        <AdminAuthGate onAuthenticated={handleAuthenticated} />
      </div>
    );
  }

  const matrixPublic = Boolean(siteSettings?.matrix_public);
  const registrationOpen = Boolean(siteSettings?.registration_open);

  return (
    <div>
      <section className="page-header" style={{ paddingBottom: 0 }}>
        <div className="container">
          <div className="admin-header-row">
            <div>
              <span className="plate-label">
                <ShieldCheck size={13} />
                Secretariat Console &middot; {authState.session?.user?.email}
              </span>
              <h1 className="page-header__title">Admin Dashboard</h1>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={loadDashboardData}
                disabled={loadingData}
              >
                <RefreshCw size={13} />
                {loadingData ? 'Refreshing…' : 'Refresh'}
              </button>
              <button
                type="button"
                className="btn btn--sm"
                id="admin-signout-btn"
                onClick={handleSignOut}
              >
                <LogOut size={13} />
                Sign Out
              </button>
            </div>
          </div>

          <div className="hub-tabs admin-tabs" role="tablist" aria-label="Admin dashboard sections">
            {[
              { id: 'overview', label: 'Overview & Controls', icon: ShieldCheck },
              { id: 'allocations', label: `Allocations (${summary.total})`, icon: Globe2 },
              { id: 'google-form', label: 'Google Form & CSV', icon: ClipboardList },
              { id: 'analytics', label: `Visitor Analytics (${visits.length})`, icon: BarChart3 }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`admin-tab-${id}`}
                aria-selected={tab === id}
                className={`hub-tab ${tab === id ? 'hub-tab--active' : ''}`}
                onClick={() => setTab(id)}
              >
                <Icon size={13} style={{ marginRight: '0.4rem', verticalAlign: '-2px' }} />
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {feedback.text && (
            <div
              className={`admin-alert ${
                feedback.type === 'error' ? 'admin-alert--error' : 'admin-alert--success'
              }`}
              style={{ marginBottom: '1.25rem' }}
            >
              {feedback.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
              <span>{feedback.text}</span>
            </div>
          )}

          {tab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
              {/* KPI Strip */}
              <div className="summary-strip" style={{ marginBottom: 0 }}>
                <div className="summary-cell">
                  <span className="summary-cell__label">Countries in DB</span>
                  <span className="summary-cell__value">{summary.total}</span>
                </div>
                <div className="summary-cell">
                  <span className="summary-cell__label">Available Seats</span>
                  <span className="summary-cell__value" style={{ color: 'var(--status-available-ink)' }}>
                    {summary.available}
                  </span>
                </div>
                <div className="summary-cell">
                  <span className="summary-cell__label">Taken / Assigned</span>
                  <span className="summary-cell__value" style={{ color: 'var(--burgundy)' }}>
                    {summary.assigned}
                  </span>
                </div>
                <div className="summary-cell">
                  <span className="summary-cell__label">Recorded Visits</span>
                  <span className="summary-cell__value">{visits.length}</span>
                </div>
              </div>

              {/* One-Click Visibility Switches */}
              <div className="admin-toggle-grid">
                <div className="admin-toggle-card">
                  <div>
                    <div className="admin-toggle-card__head">
                      {matrixPublic ? <Eye size={16} /> : <EyeOff size={16} />}
                      <strong>Country Matrix Visibility</strong>
                    </div>
                    <p className="admin-toggle-card__desc">
                      {matrixPublic
                        ? 'Public visitors can view country availability only (delegate emails, names, and notes are NEVER exposed).'
                        : 'Private mode active. Public visitors see a locked Secretariat notice and cannot access matrix rows.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={matrixPublic}
                    id="toggle-matrix-public"
                    className={`admin-switch ${matrixPublic ? 'admin-switch--on' : ''}`}
                    disabled={togglingKey === 'matrix_public'}
                    onClick={() => handleToggle('matrix_public', 'Country Matrix public visibility')}
                  >
                    <span className="admin-switch__knob" />
                    <span className="admin-switch__label">{matrixPublic ? 'Public' : 'Private'}</span>
                  </button>
                </div>

                <div className="admin-toggle-card">
                  <div>
                    <div className="admin-toggle-card__head">
                      <FileText size={16} />
                      <strong>Public Registration Page</strong>
                    </div>
                    <p className="admin-toggle-card__desc">
                      {registrationOpen
                        ? 'The /register link is visible in navigation and the registration form is live.'
                        : 'Hidden from public navigation. Visiting /register shows a clean Registration Closed notice.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={registrationOpen}
                    id="toggle-registration-open"
                    className={`admin-switch ${registrationOpen ? 'admin-switch--on' : ''}`}
                    disabled={togglingKey === 'registration_open'}
                    onClick={() => handleToggle('registration_open', 'Registration page')}
                  >
                    <span className="admin-switch__knob" />
                    <span className="admin-switch__label">{registrationOpen ? 'Open' : 'Closed'}</span>
                  </button>
                </div>
              </div>

              {/* Committee Allocation Breakdown */}
              <div className="admin-panel-card">
                <div className="admin-toolbar" style={{ marginBottom: '1rem' }}>
                  <h2 className="aside-note__title" style={{ margin: 0 }}>
                    Committee Allocation Summary
                  </h2>
                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => setTab('allocations')}
                  >
                    Manage Allocations
                  </button>
                </div>
                <div className="committee-summary-grid">
                  {byCommittee.map((item) => (
                    <div key={item.committee} className="committee-summary-cell">
                      <span className="tag tag--burgundy">{item.committee}</span>
                      <div style={{ marginTop: '0.5rem', fontFamily: 'var(--font-display)', fontSize: '1.35rem', color: 'var(--navy)' }}>
                        {item.assigned} / {item.total}
                      </div>
                      <span className="form-hint">{item.available} open seats</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Actions */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <button type="button" className="btn btn--sm" onClick={() => setTab('google-form')}>
                  Configure Google Form &amp; CSV Sync
                </button>
                <button type="button" className="btn btn--sm" onClick={() => setTab('analytics')}>
                  View Visitor Logs
                </button>
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => onNavigate('/prep-hub?tab=matrix')}
                >
                  Preview Public Matrix Page
                </button>
              </div>
            </div>
          )}

          {tab === 'allocations' && (
            <AdminAllocationsTab allocations={allocations} onRefresh={loadDashboardData} />
          )}

          {tab === 'google-form' && (
            <AdminGoogleFormTab
              siteSettings={siteSettings}
              onSettingsUpdated={onSettingsUpdated}
              allocations={allocations}
              onRefreshAllocations={loadDashboardData}
            />
          )}

          {tab === 'analytics' && (
            <AdminAnalyticsTab visits={visits} onRefreshVisits={loadDashboardData} />
          )}
        </div>
      </section>
    </div>
  );
}
