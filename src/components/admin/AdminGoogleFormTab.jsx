import React, { useState } from 'react';
import {
  ExternalLink,
  Upload,
  CheckCircle2,
  AlertCircle,
  Save,
  FileSpreadsheet
} from 'lucide-react';
import { parseCsv, autoMapDelegateHeaders } from '../../lib/csvUtils';
import { saveAllocation, updateSiteSettings } from '../../lib/dataService';

export default function AdminGoogleFormTab({
  siteSettings,
  onSettingsUpdated,
  allocations,
  onRefreshAllocations
}) {
  const [formUrl, setFormUrl] = useState(siteSettings?.google_form_url || '');
  const [sheetCsvUrl, setSheetCsvUrl] = useState(siteSettings?.google_sheet_csv_url || '');
  const [savingUrls, setSavingUrls] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  // CSV Import State
  const [csvHeaders, setCsvHeaders] = useState([]);
  const [csvRecords, setCsvRecords] = useState([]);
  const [colMap, setColMap] = useState({});
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState(null);

  const handleSaveUrls = async (e) => {
    e.preventDefault();
    setSavingUrls(true);
    setFeedback({ type: '', text: '' });
    try {
      const updated = await updateSiteSettings({
        google_form_url: formUrl.trim(),
        google_sheet_csv_url: sheetCsvUrl.trim()
      });
      onSettingsUpdated(updated);
      setFeedback({ type: 'success', text: 'Google Form settings saved.' });
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Could not save Google Form URL.' });
    } finally {
      setSavingUrls(false);
    }
  };

  const handleCsvFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportSummary(null);
    setFeedback({ type: '', text: '' });

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const { headers, records } = parseCsv(String(reader.result || ''));
        setCsvHeaders(headers);
        setCsvRecords(records);
        setColMap(autoMapDelegateHeaders(headers));
      } catch {
        setFeedback({ type: 'error', text: 'Could not parse CSV file. Ensure it is UTF-8 encoded.' });
      }
    };
    reader.readAsText(file);
  };

  const handleRunImport = async () => {
    if (csvRecords.length === 0) return;
    setImporting(true);
    setImportSummary(null);
    setFeedback({ type: '', text: '' });

    // Local mutable copy so duplicates inside the SAME CSV file are caught too
    const working = [...allocations];
    let assigned = 0;
    const skipped = [];

    for (let i = 0; i < csvRecords.length; i += 1) {
      const rec = csvRecords[i];
      const name = colMap.name ? (rec[colMap.name] || '').trim() : '';
      const email = colMap.email ? (rec[colMap.email] || '').trim().toLowerCase() : '';
      const institution = colMap.institution ? (rec[colMap.institution] || '').trim() : '';
      const phone = colMap.phone ? (rec[colMap.phone] || '').trim() : '';
      const experience = colMap.experience ? (rec[colMap.experience] || '').trim() : '';
      const countryQuery = colMap.country ? (rec[colMap.country] || '').trim().toLowerCase() : '';
      const committeeQuery = colMap.committee ? (rec[colMap.committee] || '').trim().toUpperCase() : '';
      const notes = colMap.notes ? (rec[colMap.notes] || '').trim() : '';

      if (!countryQuery) {
        skipped.push(`Row ${i + 2} (${name || email || 'unknown'}): missing country preference.`);
        continue;
      }

      const match = working.find(
        (r) =>
          (r.country_name.toLowerCase() === countryQuery ||
            r.country_code.toLowerCase() === countryQuery) &&
          (!committeeQuery || r.committee === committeeQuery)
      ) || working.find(
        (r) =>
          r.country_name.toLowerCase() === countryQuery ||
          r.country_code.toLowerCase() === countryQuery
      );

      if (!match) {
        skipped.push(`Row ${i + 2} (${name || email}): country "${rec[colMap.country]}" not found in catalog.`);
        continue;
      }

      if (match.status === 'Assigned') {
        skipped.push(`Row ${i + 2} (${name || email}): ${match.country_name} is already taken.`);
        continue;
      }

      try {
        const updatedRow = await saveAllocation(
          {
            ...match,
            status: 'Assigned',
            delegate_name: name || match.delegate_name,
            delegate_email: email || match.delegate_email,
            delegate_institution: institution || match.delegate_institution,
            delegate_phone: phone || match.delegate_phone,
            delegate_experience: experience || match.delegate_experience,
            notes: notes || match.notes
          },
          working
        );
        const idx = working.findIndex((r) => r.id === updatedRow.id);
        if (idx >= 0) working[idx] = updatedRow;
        assigned += 1;
      } catch (err) {
        skipped.push(`Row ${i + 2} (${name || email}): ${err.message}`);
      }
    }

    await onRefreshAllocations();
    setImportSummary({ assigned, skipped });
    setImporting(false);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {feedback.text && (
        <div
          className={`admin-alert ${feedback.type === 'error' ? 'admin-alert--error' : 'admin-alert--success'}`}
        >
          {feedback.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Editable Google Form URL */}
      <form className="form-sheet" onSubmit={handleSaveUrls}>
        <div>
          <span className="plate-label">Google Form Integration</span>
          <h3 className="section-title" style={{ fontSize: '1.45rem', marginTop: '0.25rem' }}>
            Delegate Intake Form Link
          </h3>
          <p className="section-intro" style={{ fontSize: '0.92rem', marginTop: '0.35rem' }}>
            Paste your Google Form share URL below. While the built-in <code>/register</code> form
            is hidden, you can use this link to collect delegate applications externally without
            exposing attendee data on the website.
          </p>
        </div>

        <div className="form-grid">
          <div className="form-field form-field--full">
            <label htmlFor="admin-google-form-url" className="form-label">
              Google Form URL
            </label>
            <input
              id="admin-google-form-url"
              type="url"
              className="form-input"
              value={formUrl}
              onChange={(e) => setFormUrl(e.target.value)}
              placeholder="https://docs.google.com/forms/d/e/.../viewform"
            />
          </div>

          <div className="form-field form-field--full">
            <label htmlFor="admin-google-sheet-csv" className="form-label">
              Optional Google Sheets Published CSV Reference URL
            </label>
            <input
              id="admin-google-sheet-csv"
              type="url"
              className="form-input"
              value={sheetCsvUrl}
              onChange={(e) => setSheetCsvUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/.../export?format=csv"
            />
            <span className="form-hint">
              Stored privately for Secretariat reference (never exposed on the public site when you
              leave responses restricted).
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <button type="submit" className="btn btn--primary btn--sm" disabled={savingUrls}>
            <Save size={14} />
            {savingUrls ? 'Saving…' : 'Save Form Settings'}
          </button>
          {formUrl.trim() && (
            <a
              href={formUrl.trim()}
              target="_blank"
              rel="noreferrer"
              className="btn btn--sm"
            >
              Open Google Form
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </form>

      {/* Sync Guide & CSV Importer */}
      <div className="form-sheet">
        <div>
          <span className="plate-label">Responses Sync</span>
          <h3 className="section-title" style={{ fontSize: '1.45rem', marginTop: '0.25rem' }}>
            Import Google Form Responses (CSV)
          </h3>
        </div>

        <div className="admin-steps-note">
          <p style={{ margin: '0 0 0.45rem', fontWeight: 600, color: 'var(--navy)' }}>
            How to sync Google Form responses into this dashboard:
          </p>
          <ol style={{ margin: 0, paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
            <li>
              <strong>Recommended (Manual CSV Import):</strong> Open your Google Form &rarr;{' '}
              <em>Responses</em> &rarr; <em>Link to Sheets</em> &rarr; <em>File &rarr; Download &rarr; Comma Separated Values (.csv)</em>, then upload it below.
            </li>
            <li>
              <strong>Automatic Sync (Optional):</strong> Use a Google Apps Script trigger (<code>onFormSubmit</code>) to POST new rows to a Vercel Serverless Function or Supabase Edge Function using your <code>service_role</code> key, enforcing the same one-person, one-country unique constraints.
            </li>
            <li>
              Rows are matched by country name or ISO code and validated against the{' '}
              <strong>one-person, one-country</strong> rule—taken countries and duplicate delegate emails are automatically skipped with a report.
            </li>
          </ol>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
          <label htmlFor="admin-csv-file-input" className="btn btn--sm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            Choose CSV File
          </label>
          <input
            id="admin-csv-file-input"
            type="file"
            accept=".csv,text/csv"
            style={{ display: 'none' }}
            onChange={handleCsvFile}
          />
          {csvRecords.length > 0 && (
            <span style={{ fontFamily: 'var(--font-ui)', fontSize: '0.8rem', color: 'var(--navy)' }}>
              <FileSpreadsheet size={14} style={{ verticalAlign: 'middle', marginRight: '0.3rem' }} />
              Loaded <strong>{csvRecords.length}</strong> rows from CSV
            </span>
          )}
        </div>

        {csvHeaders.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-grid">
              {[
                ['name', 'Delegate Name column'],
                ['email', 'Delegate Email column'],
                ['committee', 'Committee column'],
                ['country', 'Country / Portfolio column *'],
                ['institution', 'School / University column'],
                ['notes', 'Notes / Backup column']
              ].map(([fieldKey, label]) => (
                <div className="form-field" key={fieldKey}>
                  <label className="form-label" htmlFor={`map-${fieldKey}`}>{label}</label>
                  <select
                    id={`map-${fieldKey}`}
                    className="form-select"
                    value={colMap[fieldKey] || ''}
                    onChange={(e) => setColMap((p) => ({ ...p, [fieldKey]: e.target.value }))}
                  >
                    <option value="">— Ignore —</option>
                    {csvHeaders.map((h) => (
                      <option key={h} value={h}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div className="matrix-table-wrap">
              <table className="matrix-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Committee</th>
                    <th>Country</th>
                    <th>Institution</th>
                  </tr>
                </thead>
                <tbody>
                  {csvRecords.slice(0, 5).map((r, idx) => (
                    <tr key={idx}>
                      <td>{colMap.name ? r[colMap.name] : '—'}</td>
                      <td>{colMap.email ? r[colMap.email] : '—'}</td>
                      <td>{colMap.committee ? r[colMap.committee] : '—'}</td>
                      <td>{colMap.country ? r[colMap.country] : '—'}</td>
                      <td>{colMap.institution ? r[colMap.institution] : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {csvRecords.length > 5 && (
              <span className="form-hint">Showing first 5 of {csvRecords.length} rows.</span>
            )}

            <div>
              <button
                type="button"
                className="btn btn--primary btn--sm"
                id="admin-run-csv-import"
                onClick={handleRunImport}
                disabled={importing || !colMap.country}
              >
                {importing ? 'Importing…' : `Import ${csvRecords.length} Rows`}
              </button>
            </div>
          </div>
        )}

        {importSummary && (
          <div className="admin-alert admin-alert--success" style={{ flexDirection: 'column', gap: '0.5rem' }}>
            <div>
              <strong>Import complete:</strong> {importSummary.assigned} assigned,{' '}
              {importSummary.skipped.length} skipped.
            </div>
            {importSummary.skipped.length > 0 && (
              <ul style={{ margin: 0, paddingLeft: '1.15rem', fontSize: '0.78rem' }}>
                {importSummary.skipped.slice(0, 10).map((msg, i) => (
                  <li key={i}>{msg}</li>
                ))}
                {importSummary.skipped.length > 10 && (
                  <li>…and {importSummary.skipped.length - 10} more skipped rows.</li>
                )}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
