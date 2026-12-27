/**
 * CSV Parsing & Export Helpers — The Geneva MUN
 *
 * Handles RFC-4180 quoted fields (commas, escaped quotes, CRLF/LF newlines)
 * so Google Form / Google Sheets CSV exports import cleanly.
 */

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((c) => c !== '')) rows.push(row);

  if (rows.length === 0) return { headers: [], records: [] };

  const headers = rows[0];
  const records = rows.slice(1).map((cols) => {
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return obj;
  });

  return { headers, records };
}

/**
 * Heuristically detect which CSV column matches each delegate field.
 * Works with standard Google Form headers like "Full Name", "Email Address",
 * "School / University", "First-Choice Committee", "Preferred Country", etc.
 */
export function autoMapDelegateHeaders(headers) {
  const find = (patterns) =>
    headers.find((h) => {
      const lower = h.toLowerCase();
      return patterns.some((p) => lower.includes(p));
    }) || '';

  return {
    name: find(['full name', 'delegate name', 'your name', 'name']),
    email: find(['email', 'e-mail']),
    institution: find(['school', 'university', 'institution', 'college', 'organization']),
    phone: find(['phone', 'whatsapp', 'mobile', 'contact number']),
    experience: find(['experience', 'mun count', 'prior mun']),
    committee: find(['committee', 'first-choice committee', 'preferred committee']),
    country: find(['country', 'portfolio', 'first-choice country', 'preferred country', 'delegation']),
    notes: find(['notes', 'comment', 'message', 'why', 'backup', 'second-choice'])
  };
}

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsv(filename, columns, rows) {
  const headerLine = columns.map((c) => escapeCsvCell(c.label)).join(',');
  const bodyLines = rows.map((row) =>
    columns.map((c) => escapeCsvCell(typeof c.value === 'function' ? c.value(row) : row[c.key])).join(',')
  );
  const csv = [headerLine, ...bodyLines].join('\r\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
