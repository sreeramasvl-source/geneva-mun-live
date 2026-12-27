import React, { useMemo, useState } from 'react';
import { Download, Trash2, Search } from 'lucide-react';
import { downloadCsv } from '../../lib/csvUtils';
import { clearAllPageVisits } from '../../lib/dataService';

export default function AdminAnalyticsTab({ visits, onRefreshVisits }) {
  const [search, setSearch] = useState('');
  const [clearing, setClearing] = useState(false);
  const [todayPrefix] = useState(() => new Date().toISOString().slice(0, 10));

  const stats = useMemo(() => {
    const todayCount = visits.filter((v) => String(v.visited_at).startsWith(todayPrefix)).length;

    const byPath = {};
    const byDevice = {};
    visits.forEach((v) => {
      byPath[v.path] = (byPath[v.path] || 0) + 1;
      byDevice[v.device_type || 'Desktop'] = (byDevice[v.device_type || 'Desktop'] || 0) + 1;
    });

    const topPaths = Object.entries(byPath)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const devices = Object.entries(byDevice).sort((a, b) => b[1] - a[1]);

    return {
      total: visits.length,
      today: todayCount,
      topPath: topPaths[0]?.[0] || '—',
      mobileShare: visits.length
        ? Math.round(((byDevice.Mobile || 0) / visits.length) * 100)
        : 0,
      topPaths,
      devices
    };
  }, [visits, todayPrefix]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return visits;
    return visits.filter((v) =>
      [v.path, v.referrer, v.device_type, v.browser, v.timezone]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }, [visits, search]);

  const handleExport = () => {
    downloadCsv(
      `geneva-mun-visits-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { label: 'Timestamp', key: 'visited_at' },
        { label: 'Path', key: 'path' },
        { label: 'Referrer', key: 'referrer' },
        { label: 'Device', key: 'device_type' },
        { label: 'Browser', key: 'browser' },
        { label: 'Viewport', key: 'screen_size' },
        { label: 'Timezone', key: 'timezone' }
      ],
      filtered
    );
  };

  const handleClear = async () => {
    if (!window.confirm('Clear all recorded visitor logs from Supabase? This cannot be undone.')) {
      return;
    }
    setClearing(true);
    try {
      await clearAllPageVisits();
      await onRefreshVisits();
    } finally {
      setClearing(false);
    }
  };

  const maxPathCount = stats.topPaths[0]?.[1] || 1;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Summary Strip */}
      <div className="summary-strip" style={{ marginBottom: 0 }}>
        <div className="summary-cell">
          <span className="summary-cell__label">Recorded Visits</span>
          <span className="summary-cell__value">{stats.total}</span>
        </div>
        <div className="summary-cell">
          <span className="summary-cell__label">Visits Today (UTC)</span>
          <span className="summary-cell__value" style={{ color: 'var(--status-available-ink)' }}>
            {stats.today}
          </span>
        </div>
        <div className="summary-cell">
          <span className="summary-cell__label">Top Page</span>
          <span className="summary-cell__value" style={{ fontSize: '1.05rem', wordBreak: 'break-all' }}>
            {stats.topPath}
          </span>
        </div>
        <div className="summary-cell">
          <span className="summary-cell__label">Mobile Traffic</span>
          <span className="summary-cell__value" style={{ color: 'var(--burgundy)' }}>
            {stats.mobileShare}%
          </span>
        </div>
      </div>

      {/* Breakdown Bars */}
      <div className="admin-breakdown-grid">
        <div className="admin-panel-card">
          <h3 className="aside-note__title" style={{ fontSize: '1.1rem', marginBottom: '0.85rem' }}>
            Most Visited Pages
          </h3>
          {stats.topPaths.length === 0 ? (
            <p className="form-hint">No page visits recorded yet.</p>
          ) : (
            <div className="admin-bars">
              {stats.topPaths.map(([path, count]) => (
                <div key={path} className="admin-bar-row">
                  <div className="admin-bar-meta">
                    <span>{path}</span>
                    <strong>{count}</strong>
                  </div>
                  <div className="admin-bar-track">
                    <div
                      className="admin-bar-fill"
                      style={{ width: `${Math.max(4, (count / maxPathCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="admin-panel-card">
          <h3 className="aside-note__title" style={{ fontSize: '1.1rem', marginBottom: '0.85rem' }}>
            Devices
          </h3>
          {stats.devices.length === 0 ? (
            <p className="form-hint">No device data yet.</p>
          ) : (
            <div className="admin-bars">
              {stats.devices.map(([dev, count]) => (
                <div key={dev} className="admin-bar-row">
                  <div className="admin-bar-meta">
                    <span>{dev}</span>
                    <strong>{count}</strong>
                  </div>
                  <div className="admin-bar-track">
                    <div
                      className="admin-bar-fill admin-bar-fill--navy"
                      style={{ width: `${Math.max(4, (count / Math.max(1, stats.total)) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
          <p className="form-hint" style={{ marginTop: '0.85rem' }}>
            Privacy note: Admin visits (<code>/admin</code>) are excluded, and no IP addresses or
            cookies are stored. Vercel Analytics also tracks traffic when enabled in Vercel.
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className="admin-toolbar">
        <div className="search-field" style={{ maxWidth: '380px' }}>
          <Search size={15} className="search-field__icon" aria-hidden="true" />
          <input
            type="search"
            className="search-field__input"
            placeholder="Filter by path, referrer, device, browser…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={handleExport}
            disabled={filtered.length === 0}
          >
            <Download size={14} />
            Export CSV
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            style={{ color: 'var(--burgundy)' }}
            onClick={handleClear}
            disabled={clearing || visits.length === 0}
          >
            <Trash2 size={14} />
            Clear Logs
          </button>
        </div>
      </div>

      {/* Log Table */}
      <div className="matrix-table-wrap">
        <table className="matrix-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Page Path</th>
              <th>Referrer</th>
              <th>Device / Browser</th>
              <th>Viewport</th>
              <th>Timezone</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', color: 'var(--ink-subtle)', padding: '2rem' }}>
                  No visits matching your filter.
                </td>
              </tr>
            ) : (
              filtered.slice(0, 150).map((v) => (
                <tr key={v.id}>
                  <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem' }}>
                    {new Date(v.visited_at).toLocaleString()}
                  </td>
                  <td style={{ fontWeight: 500, color: 'var(--navy)' }}>{v.path}</td>
                  <td>{v.referrer || 'Direct'}</td>
                  <td>
                    {v.device_type} &middot; {v.browser}
                  </td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>{v.screen_size || '—'}</td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--ink-subtle)' }}>{v.timezone || '—'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
