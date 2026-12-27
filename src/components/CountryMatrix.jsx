import React, { useEffect, useMemo, useState } from 'react';
import { Search, RotateCcw, Lock, ShieldCheck, BookOpen } from 'lucide-react';
import { DELEGATION_TIERS } from '../data/prepHubData';
import { fetchPublicMatrix } from '../lib/dataService';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import config from '../config/conferenceConfig.json';

const COMMITTEES = ['All', 'DISEC', 'UNHRC', 'UNCSW', 'IP'];
const AVAILABILITY_OPTIONS = ['All', 'Open Only', 'Taken'];

export default function CountryMatrix({
  search,
  onSearchChange,
  committee,
  onCommitteeChange,
  availability,
  onAvailabilityChange,
  tier,
  onTierChange,
  onResetFilters,
  onRequestPortfolio,
  siteSettings,
  onNavigate,
  onSwitchToGuides
}) {
  const matrixPublic = Boolean(siteSettings?.matrix_public);
  const [rows, setRows] = useState([]);
  const [topicGroup, setTopicGroup] = useState('All');
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!matrixPublic || !isSupabaseConfigured) {
      return undefined;
    }

    fetchPublicMatrix()
      .then((data) => {
        if (!cancelled) {
          setRows(data);
          setLoadError('');
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message || 'Could not load the country matrix.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [matrixPublic]);

  const visibleRows = useMemo(
    () => (matrixPublic && isSupabaseConfigured ? rows : []),
    [matrixPublic, rows]
  );

  const availableTopicGroups = useMemo(() => {
    const scope = committee === 'All' ? visibleRows : visibleRows.filter((r) => r.committee === committee);
    return Array.from(new Set(scope.map((r) => r.topicGroup).filter(Boolean))).sort();
  }, [visibleRows, committee]);

  const activeTopicGroup = availableTopicGroups.includes(topicGroup) ? topicGroup : 'All';

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleRows.filter((row) => {
      if (committee !== 'All' && row.committee !== committee) return false;
      if (activeTopicGroup !== 'All' && row.topicGroup !== activeTopicGroup) return false;
      if (availability === 'Open Only' && row.status !== 'Available') return false;
      if (availability === 'Taken' && row.status === 'Available') return false;
      if (tier !== 'All' && row.tier !== tier) return false;
      if (q) {
        const haystack = [
          row.portfolio,
          row.countryCode,
          row.committee,
          row.topicGroup,
          row.bloc,
          row.region,
          row.tier,
          row.notes,
          ...(row.topics || [])
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [visibleRows, search, committee, activeTopicGroup, availability, tier]);

  const summary = useMemo(() => {
    const total = visibleRows.length;
    const open = visibleRows.filter((r) => r.status === 'Available').length;
    const committeesCovered = new Set(visibleRows.map((r) => r.committee)).size;
    return {
      total,
      open,
      committeesCovered,
      showing: filteredRows.length
    };
  }, [visibleRows, filteredRows]);

  const hasActiveFilters =
    search.trim() !== '' ||
    committee !== 'All' ||
    activeTopicGroup !== 'All' ||
    availability !== 'All' ||
    tier !== 'All';

  const handleFullReset = () => {
    setTopicGroup('All');
    onResetFilters();
  };

  // Private Matrix Gate — default state unless toggled ON by the Admin
  if (!matrixPublic) {
    return (
      <div className="private-gate" id="matrix-private-gate">
        <div className="private-gate__icon" aria-hidden="true">
          <Lock size={22} strokeWidth={1.65} />
        </div>
        <span className="plate-label" style={{ justifyContent: 'center' }}>
          Secretariat Access Only &middot; <span className="plate-label__num">Private</span>
        </span>
        <h2 className="private-gate__title">Country Matrix is currently private</h2>
        <p className="private-gate__copy">
          Country assignments and delegate allocations are managed privately by the Secretariat.
          Public viewing will open here once toggled on from the Admin Dashboard. For allocation
          questions, contact{' '}
          <a
            href={`mailto:${config.site.secretariatEmail}`}
            style={{ color: 'var(--burgundy)', textDecoration: 'underline', textUnderlineOffset: '2px' }}
          >
            {config.site.secretariatEmail}
          </a>
          .
        </p>
        <div className="private-gate__actions">
          <button
            type="button"
            className="btn btn--primary btn--sm"
            onClick={onSwitchToGuides}
          >
            <BookOpen size={14} />
            Read Background Guides
          </button>
          <button
            type="button"
            className="btn btn--sm"
            id="matrix-gate-admin-btn"
            onClick={() => onNavigate('/admin')}
          >
            <ShieldCheck size={14} />
            Admin Sign In
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="empty-state">
        <h3 className="empty-state__title">Loading Country Matrix…</h3>
        <p className="empty-state__copy">Fetching published availability from the Secretariat.</p>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="empty-state">
        <h3 className="empty-state__title">Unable to load Matrix</h3>
        <p className="empty-state__copy">{loadError}</p>
      </div>
    );
  }

  if (!isSupabaseConfigured || visibleRows.length === 0) {
    return (
      <div className="empty-state">
        <h3 className="empty-state__title">No countries published yet</h3>
        <p className="empty-state__copy">
          {isSupabaseConfigured
            ? 'Seed the 120-country dataset from the Admin Dashboard to publish availability here.'
            : 'Connect Supabase environment variables in Vercel to publish live country availability.'}
        </p>
        <button
          type="button"
          className="btn btn--sm"
          onClick={() => onNavigate('/admin')}
        >
          Open Admin Dashboard
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Summary Strip */}
      <div className="summary-strip" aria-label="Country matrix summary">
        <div className="summary-cell">
          <span className="summary-cell__label">Total Countries</span>
          <span className="summary-cell__value">{summary.total}</span>
        </div>
        <div className="summary-cell">
          <span className="summary-cell__label">Open Seats</span>
          <span className="summary-cell__value" style={{ color: 'var(--status-available-ink)' }}>
            {summary.open}
          </span>
        </div>
        <div className="summary-cell">
          <span className="summary-cell__label">Committees Covered</span>
          <span className="summary-cell__value">{summary.committeesCovered}</span>
        </div>
        <div className="summary-cell">
          <span className="summary-cell__label">Matching Rows</span>
          <span className="summary-cell__value" style={{ color: 'var(--burgundy)' }}>
            {summary.showing}
          </span>
        </div>
      </div>

      {/* Filter Controls */}
      <div className="filter-bar">
        <div className="filter-row">
          <div className="search-field">
            <Search size={15} className="search-field__icon" aria-hidden="true" />
            <input
              type="search"
              id="matrix-search-input"
              className="search-field__input"
              placeholder="Search country, topic group, or bloc…"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              aria-label="Search country matrix"
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
            {availableTopicGroups.length > 0 && (
              <select
                id="topic-group-filter-select"
                className="filter-select"
                value={activeTopicGroup}
                onChange={(e) => setTopicGroup(e.target.value)}
                aria-label="Filter by topic group"
              >
                <option value="All">All Topic Groups</option>
                {availableTopicGroups.map((tg) => (
                  <option key={tg} value={tg}>
                    {tg}
                  </option>
                ))}
              </select>
            )}

            <label htmlFor="tier-filter-select" className="pill-group__label" style={{ margin: 0 }}>
              Tier
            </label>
            <select
              id="tier-filter-select"
              className="filter-select"
              value={tier}
              onChange={(e) => onTierChange(e.target.value)}
            >
              <option value="All">All Tiers</option>
              {DELEGATION_TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                id="matrix-reset-inline"
                onClick={handleFullReset}
              >
                <RotateCcw size={13} />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="filter-row">
          <div className="pill-group" role="group" aria-label="Filter by committee">
            <span className="pill-group__label">Committee</span>
            {COMMITTEES.map((c) => (
              <button
                key={c}
                type="button"
                id={`matrix-committee-${c.toLowerCase()}`}
                className={`filter-pill ${committee === c ? 'filter-pill--active' : ''}`}
                onClick={() => onCommitteeChange(c)}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="pill-group" role="group" aria-label="Filter by availability">
            <span className="pill-group__label">Status</span>
            {AVAILABILITY_OPTIONS.map((opt) => (
              <button
                key={opt}
                type="button"
                id={`matrix-availability-${opt.toLowerCase().replace(/\s+/g, '-')}`}
                className={`filter-pill ${availability === opt ? 'filter-pill--active' : ''}`}
                onClick={() => onAvailabilityChange(opt)}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Empty State */}
      {filteredRows.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state__title">No matching countries found</h3>
          <p className="empty-state__copy">
            Try clearing the search query or widening the committee, topic group, availability, or tier filters.
          </p>
          <button
            type="button"
            className="btn btn--primary btn--sm"
            id="matrix-empty-reset"
            onClick={handleFullReset}
          >
            Reset filters
          </button>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="matrix-table-wrap">
            <table className="matrix-table">
              <thead>
                <tr>
                  <th>Country</th>
                  <th>Committee &amp; Topic Group</th>
                  <th>Status</th>
                  <th>Bloc / Region</th>
                  <th style={{ textAlign: 'right' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => {
                  const statusClass =
                    row.status === 'Available'
                      ? 'available'
                      : row.status === 'Taken' || row.status === 'Assigned'
                        ? 'assigned'
                        : row.status.toLowerCase();
                  return (
                    <tr key={row.id}>
                      <td>
                        <span className="matrix-country">{row.portfolio}</span>
                        <span className="matrix-tier">
                          {row.countryCode} &middot; {row.tier}
                        </span>
                      </td>
                      <td>
                        <span className="tag tag--burgundy">{row.committee}</span>
                        <span
                          style={{
                            display: 'block',
                            marginTop: '0.25rem',
                            fontSize: '0.76rem',
                            color: 'var(--ink-muted)'
                          }}
                        >
                          {row.topicGroup}
                        </span>
                      </td>
                      <td>
                        <span className={`status-badge status-badge--${statusClass}`}>
                          {row.status}
                        </span>
                      </td>
                      <td>
                        <span style={{ display: 'block', color: 'var(--navy)' }}>{row.bloc}</span>
                        <span style={{ display: 'block', fontSize: '0.73rem', color: 'var(--ink-subtle)' }}>
                          {row.region}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className={`btn btn--sm ${row.status === 'Available' ? 'btn--primary' : ''}`}
                          onClick={() => onRequestPortfolio(row)}
                        >
                          {row.status === 'Available' ? 'View Seat' : 'Taken'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Stacked Cards (<640px) */}
          <div className="matrix-cards">
            {filteredRows.map((row) => {
              const statusClass =
                row.status === 'Available'
                  ? 'available'
                  : row.status === 'Taken' || row.status === 'Assigned'
                    ? 'assigned'
                    : row.status.toLowerCase();
              return (
                <div key={row.id} className="matrix-mobile-card">
                  <div className="matrix-mobile-card__top">
                    <div>
                      <span className="matrix-country">{row.portfolio}</span>
                      <span className="matrix-tier">
                        {row.countryCode} &middot; {row.tier}
                      </span>
                    </div>
                    <span className={`status-badge status-badge--${statusClass}`}>
                      {row.status}
                    </span>
                  </div>
                  <div className="matrix-mobile-card__meta">
                    <span className="tag tag--burgundy">{row.committee}</span>
                    <span className="tag">{row.topicGroup}</span>
                    <span className="tag">{row.region}</span>
                  </div>
                  <button
                    type="button"
                    className={`btn btn--sm ${row.status === 'Available' ? 'btn--primary' : ''}`}
                    style={{ width: '100%' }}
                    onClick={() => onRequestPortfolio(row)}
                  >
                    {row.status === 'Available' ? 'View Seat' : 'Taken'}
                  </button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
