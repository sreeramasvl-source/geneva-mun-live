import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Download,
  Pencil,
  Trash2,
  X,
  RotateCcw,
  Globe2,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { DELEGATION_TIERS, MATRIX_STATUSES } from '../../data/prepHubData';
import {
  saveAllocation,
  deleteAllocation,
  seedCountryCatalog
} from '../../lib/dataService';
import { downloadCsv } from '../../lib/csvUtils';

const COMMITTEES = ['All', 'DISEC', 'UNHRC', 'UNCSW', 'IP'];

const EMPTY_RECORD = {
  id: '',
  country_name: '',
  country_code: '',
  committee: 'DISEC',
  topic_group: 'Active Security Stakes & High Defense Needs',
  region: '',
  bloc: '',
  tier: 'Regional',
  rationale: '',
  topics: '',
  status: 'Available',
  delegate_name: '',
  delegate_email: '',
  delegate_institution: '',
  delegate_phone: '',
  delegate_experience: '',
  notes: ''
};

export default function AdminAllocationsTab({ allocations, onRefresh }) {
  const [search, setSearch] = useState('');
  const [committee, setCommittee] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [topicFilter, setTopicFilter] = useState('All');

  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const topicGroups = useMemo(() => {
    const scope =
      committee === 'All'
        ? allocations
        : allocations.filter((r) => r.committee === committee);
    return Array.from(new Set(scope.map((r) => r.topic_group).filter(Boolean))).sort();
  }, [allocations, committee]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allocations.filter((r) => {
      if (committee !== 'All' && r.committee !== committee) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (topicFilter !== 'All' && r.topic_group !== topicFilter) return false;
      if (q) {
        const hay = [
          r.country_name,
          r.country_code,
          r.committee,
          r.topic_group,
          r.region,
          r.bloc,
          r.status,
          r.delegate_name,
          r.delegate_email,
          r.delegate_institution,
          r.notes
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allocations, search, committee, statusFilter, topicFilter]);

  const showMessage = (type, text) => {
    setFeedback({ type, text });
    if (type === 'success') {
      setTimeout(() => setFeedback({ type: '', text: '' }), 4500);
    }
  };

  const handleOpenNew = () => {
    setFeedback({ type: '', text: '' });
    setEditing({ ...EMPTY_RECORD });
  };

  const handleOpenEdit = (row) => {
    setFeedback({ type: '', text: '' });
    setEditing({
      ...EMPTY_RECORD,
      ...row,
      topics: Array.isArray(row.topics) ? row.topics.join(', ') : row.topics || ''
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: '', text: '' });
    try {
      await saveAllocation(editing, allocations);
      setEditing(null);
      await onRefresh();
      showMessage('success', `Saved ${editing.country_name} (${editing.committee}).`);
    } catch (err) {
      showMessage('error', err.message || 'Could not save allocation.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (row) => {
    if (!window.confirm(`Delete ${row.country_name} (${row.committee})? This cannot be undone.`)) {
      return;
    }
    try {
      await deleteAllocation(row.id);
      await onRefresh();
      showMessage('success', `Deleted ${row.country_name}.`);
    } catch (err) {
      showMessage('error', err.message || 'Could not delete country.');
    }
  };

  const handleUnassign = async (row) => {
    if (!window.confirm(`Release ${row.country_name} back to Available?`)) return;
    try {
      await saveAllocation(
        {
          ...row,
          status: 'Available',
          delegate_name: '',
          delegate_email: '',
          delegate_institution: '',
          delegate_phone: '',
          delegate_experience: ''
        },
        allocations
      );
      await onRefresh();
      showMessage('success', `${row.country_name} is now Available again.`);
    } catch (err) {
      showMessage('error', err.message || 'Could not release country.');
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setFeedback({ type: '', text: '' });
    try {
      const count = await seedCountryCatalog();
      await onRefresh();
      showMessage(
        'success',
        `Seeded ${count} curated countries across DISEC, UNHRC, UNCSW, and IP (existing entries preserved).`
      );
    } catch (err) {
      showMessage('error', err.message || 'Could not seed country catalog.');
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = () => {
    downloadCsv(
      `geneva-mun-allocations-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { label: 'ID', key: 'id' },
        { label: 'Country', key: 'country_name' },
        { label: 'ISO Code', key: 'country_code' },
        { label: 'Committee', key: 'committee' },
        { label: 'Topic Group', key: 'topic_group' },
        { label: 'Region', key: 'region' },
        { label: 'Bloc', key: 'bloc' },
        { label: 'Tier', key: 'tier' },
        { label: 'Status', key: 'status' },
        { label: 'Delegate Name', key: 'delegate_name' },
        { label: 'Delegate Email', key: 'delegate_email' },
        { label: 'Institution', key: 'delegate_institution' },
        { label: 'Phone', key: 'delegate_phone' },
        { label: 'Experience', key: 'delegate_experience' },
        { label: 'Notes', key: 'notes' },
        { label: 'Rationale', key: 'rationale' }
      ],
      filtered
    );
  };

  const hasFilters =
    search.trim() !== '' || committee !== 'All' || statusFilter !== 'All' || topicFilter !== 'All';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {feedback.text && (
        <div
          className={`admin-alert ${
            feedback.type === 'error' ? 'admin-alert--error' : 'admin-alert--success'
          }`}
          role="status"
        >
          {feedback.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="admin-toolbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center' }}>
          <button type="button" className="btn btn--primary btn--sm" id="admin-add-country-btn" onClick={handleOpenNew}>
            <Plus size={14} />
            Add Country / Seat
          </button>
          <button
            type="button"
            className="btn btn--sm"
            id="admin-seed-catalog-btn"
            onClick={handleSeed}
            disabled={seeding}
          >
            <Globe2 size={14} />
            {seeding ? 'Seeding…' : allocations.length === 0 ? 'Seed 120 Countries' : 'Sync Missing from 120 Catalog'}
          </button>
        </div>
        <button
          type="button"
          className="btn btn--ghost btn--sm"
          id="admin-export-allocations-csv"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
        >
          <Download size={14} />
          Export CSV ({filtered.length})
        </button>
      </div>

      {/* Filters */}
      <div className="filter-bar" style={{ marginBottom: 0 }}>
        <div className="filter-row">
          <div className="search-field">
            <Search size={15} className="search-field__icon" aria-hidden="true" />
            <input
              type="search"
              id="admin-allocations-search"
              className="search-field__input"
              placeholder="Search country, delegate name, email, school, or topic…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by allocation status"
            >
              <option value="All">All Statuses</option>
              {MATRIX_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>

            <select
              className="filter-select"
              value={topicFilter}
              onChange={(e) => setTopicFilter(e.target.value)}
              aria-label="Filter by topic group"
            >
              <option value="All">All Topic Groups</option>
              {topicGroups.map((tg) => (
                <option key={tg} value={tg}>
                  {tg}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  setSearch('');
                  setCommittee('All');
                  setStatusFilter('All');
                  setTopicFilter('All');
                }}
              >
                <RotateCcw size={13} />
                Reset
              </button>
            )}
          </div>
        </div>

        <div className="filter-row">
          <div className="pill-group">
            <span className="pill-group__label">Committee</span>
            {COMMITTEES.map((c) => (
              <button
                key={c}
                type="button"
                className={`filter-pill ${committee === c ? 'filter-pill--active' : ''}`}
                onClick={() => {
                  setCommittee(c);
                  setTopicFilter('All');
                }}
              >
                {c}
              </button>
            ))}
          </div>
          <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.75rem', color: 'var(--ink-subtle)' }}>
            One-person, one-country enforced server-side &amp; client-side
          </span>
        </div>
      </div>

      {/* Table */}
      {filtered.length === 0 ? (
        <div className="empty-state">
          <h3 className="empty-state__title">
            {allocations.length === 0 ? 'No countries in database yet' : 'No matching rows'}
          </h3>
          <p className="empty-state__copy">
            {allocations.length === 0
              ? 'Click "Seed 120 Countries" above to populate all 120 real countries grouped by topic across DISEC, UNHRC, UNCSW, and IP.'
              : 'Adjust your search or filters to view other allocations.'}
          </p>
        </div>
      ) : (
        <div className="matrix-table-wrap">
          <table className="matrix-table admin-table">
            <thead>
              <tr>
                <th>Country</th>
                <th>Committee / Topic</th>
                <th>Status</th>
                <th>Delegate</th>
                <th>Institution / Notes</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id}>
                  <td>
                    <span className="matrix-country">{row.country_name}</span>
                    <span className="matrix-tier">
                      {row.country_code} &middot; {row.region || '—'} &middot; {row.tier}
                    </span>
                  </td>
                  <td>
                    <span className="tag tag--burgundy">{row.committee}</span>
                    <span className="admin-cell-sub">{row.topic_group}</span>
                  </td>
                  <td>
                    <span className={`status-badge status-badge--${row.status.toLowerCase()}`}>
                      {row.status}
                    </span>
                  </td>
                  <td>
                    {row.delegate_name || row.delegate_email ? (
                      <>
                        <span style={{ display: 'block', fontWeight: 500, color: 'var(--navy)' }}>
                          {row.delegate_name || '—'}
                        </span>
                        <span className="admin-cell-sub">{row.delegate_email || '—'}</span>
                      </>
                    ) : (
                      <span style={{ color: 'var(--ink-subtle)', fontStyle: 'italic' }}>Unassigned</span>
                    )}
                  </td>
                  <td>
                    <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--ink)' }}>
                      {row.delegate_institution || '—'}
                    </span>
                    {row.notes && (
                      <span className="admin-cell-sub" title={row.notes}>
                        {row.notes.length > 48 ? `${row.notes.slice(0, 48)}…` : row.notes}
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                    <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        title="Edit / Reassign"
                        onClick={() => handleOpenEdit(row)}
                      >
                        <Pencil size={13} />
                      </button>
                      {row.status !== 'Available' && (
                        <button
                          type="button"
                          className="btn btn--ghost btn--sm"
                          title="Release to Available"
                          onClick={() => handleUnassign(row)}
                        >
                          <RotateCcw size={13} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        title="Delete"
                        style={{ color: 'var(--burgundy)' }}
                        onClick={() => handleDelete(row)}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Edit / Add Drawer */}
      {editing && (
        <div
          className="drawer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-edit-drawer-title"
          onClick={() => setEditing(null)}
        >
          <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <div>
                <span className="plate-label">Allocation Record</span>
                <h2 className="drawer-title" id="admin-edit-drawer-title">
                  {editing.id ? `Edit ${editing.country_name}` : 'Add Country / Portfolio'}
                </h2>
              </div>
              <button
                type="button"
                className="drawer-close"
                aria-label="Close editor"
                onClick={() => setEditing(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form className="drawer-body" onSubmit={handleSave} id="admin-allocation-form">
              {feedback.type === 'error' && (
                <div className="admin-alert admin-alert--error">
                  <AlertCircle size={16} />
                  <span>{feedback.text}</span>
                </div>
              )}

              <div className="form-grid">
                <div className="form-field">
                  <label className="form-label" htmlFor="ed-country">Country Name *</label>
                  <input
                    id="ed-country"
                    required
                    className="form-input"
                    value={editing.country_name}
                    onChange={(e) => setEditing((p) => ({ ...p, country_name: e.target.value }))}
                    placeholder="e.g., Ukraine"
                  />
                </div>
                <div className="form-field">
                  <label className="form-label" htmlFor="ed-code">ISO Code *</label>
                  <input
                    id="ed-code"
                    required
                    maxLength={6}
                    className="form-input"
                    value={editing.country_code}
                    onChange={(e) => setEditing((p) => ({ ...p, country_code: e.target.value.toUpperCase() }))}
                    placeholder="UA"
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="ed-committee">Committee *</label>
                  <select
                    id="ed-committee"
                    className="form-select"
                    value={editing.committee}
                    onChange={(e) => setEditing((p) => ({ ...p, committee: e.target.value }))}
                  >
                    <option value="DISEC">DISEC</option>
                    <option value="UNHRC">UNHRC</option>
                    <option value="UNCSW">UNCSW</option>
                    <option value="IP">IP</option>
                  </select>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="ed-status">Status *</label>
                  <select
                    id="ed-status"
                    className="form-select"
                    value={editing.status}
                    onChange={(e) => setEditing((p) => ({ ...p, status: e.target.value }))}
                  >
                    {MATRIX_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field form-field--full">
                  <label className="form-label" htmlFor="ed-topic-group">Topic Group *</label>
                  <input
                    id="ed-topic-group"
                    required
                    className="form-input"
                    value={editing.topic_group}
                    onChange={(e) => setEditing((p) => ({ ...p, topic_group: e.target.value }))}
                    placeholder="e.g., Active Security Stakes & High Defense Needs"
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="ed-region">Region</label>
                  <input
                    id="ed-region"
                    className="form-input"
                    value={editing.region}
                    onChange={(e) => setEditing((p) => ({ ...p, region: e.target.value }))}
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="ed-tier">Tier</label>
                  <select
                    id="ed-tier"
                    className="form-select"
                    value={editing.tier}
                    onChange={(e) => setEditing((p) => ({ ...p, tier: e.target.value }))}
                  >
                    {DELEGATION_TIERS.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field form-field--full">
                  <label className="form-label" htmlFor="ed-bloc">Bloc</label>
                  <input
                    id="ed-bloc"
                    className="form-input"
                    value={editing.bloc}
                    onChange={(e) => setEditing((p) => ({ ...p, bloc: e.target.value }))}
                  />
                </div>

                <div className="form-field form-field--full">
                  <label className="form-label" htmlFor="ed-rationale">Topic Relevance / Brief</label>
                  <textarea
                    id="ed-rationale"
                    rows={2}
                    className="form-textarea"
                    value={editing.rationale}
                    onChange={(e) => setEditing((p) => ({ ...p, rationale: e.target.value }))}
                  />
                </div>
              </div>

              <div className="reader-section" style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--rule)' }}>
                <h3 className="reader-section__heading" style={{ marginBottom: '0.75rem' }}>
                  Assigned Delegate Details (Private)
                </h3>
                <div className="form-grid">
                  <div className="form-field">
                    <label className="form-label" htmlFor="ed-del-name">Delegate Name</label>
                    <input
                      id="ed-del-name"
                      className="form-input"
                      value={editing.delegate_name || ''}
                      onChange={(e) => setEditing((p) => ({ ...p, delegate_name: e.target.value }))}
                      placeholder="Full name"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="ed-del-email">Delegate Email</label>
                    <input
                      id="ed-del-email"
                      type="email"
                      className="form-input"
                      value={editing.delegate_email || ''}
                      onChange={(e) => setEditing((p) => ({ ...p, delegate_email: e.target.value }))}
                      placeholder="Unique per assigned seat"
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="ed-del-inst">School / Institution</label>
                    <input
                      id="ed-del-inst"
                      className="form-input"
                      value={editing.delegate_institution || ''}
                      onChange={(e) => setEditing((p) => ({ ...p, delegate_institution: e.target.value }))}
                    />
                  </div>
                  <div className="form-field">
                    <label className="form-label" htmlFor="ed-del-phone">Phone / WhatsApp</label>
                    <input
                      id="ed-del-phone"
                      className="form-input"
                      value={editing.delegate_phone || ''}
                      onChange={(e) => setEditing((p) => ({ ...p, delegate_phone: e.target.value }))}
                    />
                  </div>
                  <div className="form-field form-field--full">
                    <label className="form-label" htmlFor="ed-del-notes">Secretariat Notes</label>
                    <textarea
                      id="ed-del-notes"
                      rows={2}
                      className="form-textarea"
                      value={editing.notes || ''}
                      onChange={(e) => setEditing((p) => ({ ...p, notes: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              <div className="drawer-footer" style={{ padding: '1rem 0 0', background: 'transparent' }}>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setEditing(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn--primary btn--sm" disabled={saving}>
                  {saving ? 'Saving…' : 'Save Allocation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
