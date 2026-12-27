import React, { useState } from 'react';
import { Lock, AlertCircle, Database } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabaseClient';
import { signInAdmin } from '../../lib/dataService';

export default function AdminAuthGate({ onAuthenticated }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await signInAdmin(email, password);
      onAuthenticated(result);
    } catch (err) {
      setError(err.message || 'Sign-in failed. Please verify your admin credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section">
      <div className="container">
        <div className="admin-auth-card">
          <div style={{ marginBottom: '0.9rem' }}>
            <div className="private-gate__icon" aria-hidden="true" style={{ marginBottom: 0 }}>
              <Lock size={20} strokeWidth={1.65} />
            </div>
          </div>
          <span className="plate-label">
            Secretariat Portal &middot; <span className="plate-label__num">Restricted</span>
          </span>
          <h2 className="section-title" style={{ fontSize: '1.85rem', margin: '0.4rem 0 0.5rem' }}>
            Admin Sign In
          </h2>
          <p className="section-intro" style={{ marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            Protected via Supabase Authentication and server-side Row Level Security. Only
            allowlisted Secretariat accounts can view delegate data or modify settings.
          </p>

          {!isSupabaseConfigured ? (
            <div className="admin-alert admin-alert--warning" id="admin-env-missing-alert">
              <Database size={18} style={{ flexShrink: 0, marginTop: '0.15rem' }} />
              <div>
                <strong>Supabase is not yet connected.</strong>
                <p style={{ margin: '0.35rem 0 0.6rem' }}>
                  To enable secure email/password login, private matrix storage, Google Form
                  imports, and visitor logs, add these environment variables in{' '}
                  <strong>Vercel &rarr; Project Settings &rarr; Environment Variables</strong> (or
                  your local <code>.env.local</code>):
                </p>
                <pre className="admin-code-block">
{`VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key`}
                </pre>
                <p style={{ margin: '0.6rem 0 0', fontSize: '0.8rem' }}>
                  Then run <code>supabase/schema.sql</code> in the Supabase SQL Editor, create your
                  admin user in Supabase Auth, insert your user into <code>admin_users</code>, and
                  redeploy on Vercel. See <code>SETUP.md</code> for full instructions.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="admin-auth-form" id="admin-login-form">
              {error && (
                <div className="admin-alert admin-alert--error" role="alert">
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '0.15rem' }} />
                  <span>{error}</span>
                </div>
              )}

              <div className="form-field">
                <label htmlFor="admin-email" className="form-label">
                  Admin Email
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  autoComplete="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="secretariat@example.com"
                />
              </div>

              <div className="form-field">
                <label htmlFor="admin-password" className="form-label">
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  autoComplete="current-password"
                  className="form-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your Supabase Auth password"
                />
              </div>

              <button
                type="submit"
                id="admin-login-submit"
                className="btn btn--primary"
                style={{ width: '100%', marginTop: '0.4rem' }}
                disabled={submitting}
              >
                {submitting ? 'Verifying…' : 'Sign In to Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
