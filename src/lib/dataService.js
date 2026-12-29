/**
 * Data Service Layer — The Geneva MUN
 *
 * Centralizes all Supabase reads/writes for:
 *   - Site settings (matrix_public, registration_open, google_form_url, google_sheet_csv_url)
 *   - Public PII-free Country Matrix view (`public_country_matrix`)
 *   - Admin-only allocations CRUD (`country_allocations`) with strict
 *     one-person, one-country validation
 *   - Visitor analytics reads/cleanup (`page_visits`)
 *   - Admin Auth session & allowlist verification
 */
import config from '../config/conferenceConfig.json';
import countriesByTopic from '../data/countriesByTopic.json';
import { supabase, isSupabaseConfigured } from './supabaseClient';

export const DEFAULT_SITE_SETTINGS = {
  matrix_public: Boolean(config.features?.matrixPublic),
  registration_open: Boolean(config.features?.showRegistration || config.site?.registrationOpen),
  google_form_url: config.integrations?.googleFormUrl || import.meta.env.VITE_GOOGLE_FORM_URL || '',
  google_sheet_csv_url: config.integrations?.googleSheetCsvUrl || ''
};

/* --------------------------------------------------------------------------
 * Auth Helpers
 * ------------------------------------------------------------------------ */

export async function getSessionAndAdminStatus() {
  if (!isSupabaseConfigured || !supabase) {
    return { session: null, isAdmin: false, configured: false };
  }
  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  if (sessionErr || !sessionData?.session) {
    return { session: null, isAdmin: false, configured: true };
  }
  const userId = sessionData.session.user.id;
  const { data: adminRow, error: adminErr } = await supabase
    .from('admin_users')
    .select('user_id, email, role')
    .eq('user_id', userId)
    .maybeSingle();

  if (adminErr) {
    return { session: sessionData.session, isAdmin: false, configured: true, adminError: adminErr.message };
  }
  return { session: sessionData.session, isAdmin: Boolean(adminRow), adminRow, configured: true };
}

export async function signInAdmin(email, password) {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in Vercel.');
  }
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;

  const { data: adminRow, error: adminErr } = await supabase
    .from('admin_users')
    .select('user_id, email, role')
    .eq('user_id', data.user.id)
    .maybeSingle();

  if (adminErr || !adminRow) {
    await supabase.auth.signOut();
    throw new Error('This account is not listed in the admin_users allowlist in Supabase.');
  }
  return { session: data.session, adminRow };
}

export async function signOutAdmin() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

/* --------------------------------------------------------------------------
 * Site Settings (Public Read, Admin Write)
 * ------------------------------------------------------------------------ */

export async function fetchSiteSettings() {
  if (!isSupabaseConfigured || !supabase) {
    return { ...DEFAULT_SITE_SETTINGS, source: 'config' };
  }
  const { data, error } = await supabase
    .from('site_settings')
    .select('matrix_public, registration_open, google_form_url, google_sheet_csv_url, updated_at')
    .eq('id', 1)
    .maybeSingle();

  if (error || !data) {
    return { ...DEFAULT_SITE_SETTINGS, source: 'config' };
  }
  return { ...DEFAULT_SITE_SETTINGS, ...data, source: 'supabase' };
}

export async function updateSiteSettings(patch) {
  if (!supabase) throw new Error('Supabase not configured.');
  const { data: userData } = await supabase.auth.getUser();
  const payload = {
    ...patch,
    updated_at: new Date().toISOString(),
    updated_by: userData?.user?.id || null
  };
  const { data, error } = await supabase
    .from('site_settings')
    .update(payload)
    .eq('id', 1)
    .select()
    .single();
  if (error) throw error;
  return data;
}

/* --------------------------------------------------------------------------
 * Public Matrix (PII-free view — returns rows ONLY when matrix_public = true)
 * ------------------------------------------------------------------------ */

export async function fetchPublicMatrix() {
  if (!isSupabaseConfigured || !supabase) return [];
  const { data, error } = await supabase
    .from('public_country_matrix')
    .select('id, country_name, country_code, committee, topic_group, region, bloc, tier, rationale, topics, status')
    .order('committee', { ascending: true })
    .order('topic_group', { ascending: true })
    .order('country_name', { ascending: true });
  if (error) throw error;
  return (data || []).map((row) => ({
    ...row,
    portfolio: row.country_name,
    countryCode: row.country_code,
    topicGroup: row.topic_group,
    notes: row.rationale,
    topics: Array.isArray(row.topics) ? row.topics : []
  }));
}

/* --------------------------------------------------------------------------
 * Admin Country Allocations CRUD (Strict one-person, one-country rule)
 * ------------------------------------------------------------------------ */

export async function fetchAdminAllocations() {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('country_allocations')
    .select('*')
    .order('committee', { ascending: true })
    .order('topic_group', { ascending: true })
    .order('country_name', { ascending: true });
  if (error) throw error;
  return data || [];
}

/**
 * Validates the one-person, one-country rule client-side before saving.
 * (Supabase also enforces unique constraints server-side!)
 */
export function validateAllocationConflict(candidate, existingRows) {
  const code = (candidate.country_code || '').trim().toUpperCase();
  const name = (candidate.country_name || '').trim().toLowerCase();
  const email = (candidate.delegate_email || '').trim().toLowerCase();

  if (!name) return 'Country name is required.';
  if (!code) return 'ISO country code (e.g., UA, DE, NG) is required.';

  const dupCountry = existingRows.find(
    (r) =>
      r.id !== candidate.id &&
      (r.country_code.toUpperCase() === code || r.country_name.toLowerCase() === name)
  );
  if (dupCountry) {
    return `${dupCountry.country_name} (${dupCountry.country_code}) already exists in ${dupCountry.committee}.`;
  }

  if (candidate.status === 'Assigned' && email) {
    const dupDelegate = existingRows.find(
      (r) =>
        r.id !== candidate.id &&
        r.status === 'Assigned' &&
        (r.delegate_email || '').trim().toLowerCase() === email
    );
    if (dupDelegate) {
      return `One-person, one-country rule: ${email} is already assigned to ${dupDelegate.country_name} (${dupDelegate.committee}).`;
    }
  }

  return null;
}

export async function saveAllocation(record, existingRows = []) {
  if (!supabase) throw new Error('Supabase not configured.');
  const conflict = validateAllocationConflict(record, existingRows);
  if (conflict) throw new Error(conflict);

  const id =
    record.id?.trim() ||
    `${record.committee.toLowerCase()}-${record.country_code.trim().toLowerCase()}`;

  const payload = {
    id,
    country_name: record.country_name.trim(),
    country_code: record.country_code.trim().toUpperCase(),
    committee: record.committee,
    topic_group: (record.topic_group || 'General').trim(),
    region: (record.region || '').trim(),
    bloc: (record.bloc || '').trim(),
    tier: record.tier || 'Regional',
    rationale: (record.rationale || '').trim(),
    topics: Array.isArray(record.topics)
      ? record.topics.filter(Boolean)
      : String(record.topics || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
    status: record.status || 'Available',
    delegate_name: record.status === 'Available' ? null : (record.delegate_name || '').trim() || null,
    delegate_email: record.status === 'Available' ? null : (record.delegate_email || '').trim().toLowerCase() || null,
    delegate_institution: record.status === 'Available' ? null : (record.delegate_institution || '').trim() || null,
    delegate_phone: record.status === 'Available' ? null : (record.delegate_phone || '').trim() || null,
    delegate_experience: record.status === 'Available' ? null : (record.delegate_experience || '').trim() || null,
    notes: (record.notes || '').trim() || null
  };

  const { data, error } = await supabase
    .from('country_allocations')
    .upsert(payload, { onConflict: 'id' })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      throw new Error('Conflict blocked by database rule: either the country is already taken or this delegate email already holds another country.');
    }
    throw error;
  }
  return data;
}

export async function deleteAllocation(id) {
  if (!supabase) throw new Error('Supabase not configured.');
  const { error } = await supabase.from('country_allocations').delete().eq('id', id);
  if (error) throw error;
}

/**
 * Seeds all 120 curated countries from src/data/countriesByTopic.json into Supabase.
 * Existing rows are ignored (never overwrites assigned delegates).
 */
export async function seedCountryCatalog() {
  if (!supabase) throw new Error('Supabase not configured.');
  const rows = countriesByTopic.map((c) => ({
    id: c.id,
    country_name: c.country,
    country_code: c.isoCode.toUpperCase(),
    committee: c.committee,
    topic_group: c.topicGroup,
    region: c.region,
    bloc: c.bloc,
    tier: c.tier,
    rationale: c.rationale,
    topics: c.topics || [],
    status: 'Available'
  }));

  const { error } = await supabase
    .from('country_allocations')
    .upsert(rows, { onConflict: 'id', ignoreDuplicates: true });

  if (error) throw error;
  return rows.length;
}

/* --------------------------------------------------------------------------
 * Visitor Analytics (Admin Read & Clear)
 * ------------------------------------------------------------------------ */

export async function fetchPageVisits(limit = 500) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('page_visits')
    .select('id, path, referrer, device_type, browser, screen_size, timezone, visited_at')
    .order('visited_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data || [];
}

export async function clearAllPageVisits() {
  if (!supabase) throw new Error('Supabase not configured.');
  const { error } = await supabase
    .from('page_visits')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000');
  if (error) throw error;
}
