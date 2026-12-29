/**
 * Lightweight Visitor Tracking — The Geneva MUN
 *
 * Logs anonymous page views (path, referrer, device type, browser, screen size,
 * timezone) to Supabase `page_visits` table when configured.
 * Skips `/admin` routes so organizer sessions do not skew visitor stats.
 * Does NOT store IP addresses, cookies, or personal identifiers.
 */
import { supabase, isSupabaseConfigured } from './supabaseClient';

let lastLoggedKey = '';
let lastLoggedAt = 0;

export function detectDeviceType() {
  const ua = navigator.userAgent || '';
  if (/tablet|ipad|playbook|silk/i.test(ua)) return 'Tablet';
  if (/mobi|android|iphone|ipod|blackberry|opera mini|iemobile/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

export function detectBrowser() {
  const ua = navigator.userAgent || '';
  if (/edg\//i.test(ua)) return 'Edge';
  if (/opr\//i.test(ua) || /opera/i.test(ua)) return 'Opera';
  if (/firefox\//i.test(ua)) return 'Firefox';
  if (/chrome\//i.test(ua) && !/edg\//i.test(ua)) return 'Chrome';
  if (/safari\//i.test(ua) && !/chrome\//i.test(ua)) return 'Safari';
  return 'Other';
}

export async function logPageVisit(path, enabled = true) {
  if (!enabled || !isSupabaseConfigured || !supabase) return;
  if (!path || path.startsWith('/admin')) return;

  // Deduplicate rapid StrictMode double-effects on the same route
  const now = Date.now();
  if (lastLoggedKey === path && now - lastLoggedAt < 2500) return;
  lastLoggedKey = path;
  lastLoggedAt = now;

  const referrer = (() => {
    try {
      if (!document.referrer) return 'Direct';
      const refUrl = new URL(document.referrer);
      if (refUrl.origin === window.location.origin) return 'Internal';
      return refUrl.hostname.slice(0, 120);
    } catch {
      return 'Direct';
    }
  })();

  const timezone = (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      return '';
    }
  })();

  try {
    await supabase.from('page_visits').insert({
      path: path.slice(0, 300),
      referrer,
      device_type: detectDeviceType(),
      browser: detectBrowser(),
      screen_size: `${window.innerWidth}x${window.innerHeight}`,
      timezone
    });
  } catch {
    // Analytics must never interrupt page navigation
  }
}
