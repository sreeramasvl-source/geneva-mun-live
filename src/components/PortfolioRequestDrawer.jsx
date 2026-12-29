import React, { useEffect } from 'react';
import { X, ArrowRight, ExternalLink } from 'lucide-react';
import config from '../config/conferenceConfig.json';

export default function PortfolioRequestDrawer({
  entry,
  onClose,
  onProceedToRegister,
  siteSettings
}) {
  useEffect(() => {
    if (!entry) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [entry, onClose]);

  if (!entry) return null;

  const isOpen = entry.status === 'Available';
  const statusClass = `status-badge status-badge--${
    isOpen ? 'available' : entry.status === 'Taken' || entry.status === 'Assigned' ? 'assigned' : entry.status.toLowerCase()
  }`;
  const registrationOpen = Boolean(siteSettings?.registration_open);
  const googleFormUrl = (siteSettings?.google_form_url || '').trim();

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portfolio-drawer-title"
      onClick={onClose}
    >
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div>
            <span className="plate-label">
              {entry.committee} &middot; {entry.tier}
            </span>
            <h2 className="drawer-title" id="portfolio-drawer-title">
              {entry.portfolio}
            </h2>
          </div>
          <button
            type="button"
            className="drawer-close"
            id="close-portfolio-drawer"
            onClick={onClose}
            aria-label="Close portfolio drawer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', alignItems: 'center' }}>
            <span className={statusClass}>{entry.status}</span>
            <span className="tag">{entry.topicGroup || entry.bloc}</span>
            <span className="tag">{entry.region}</span>
          </div>

          {!isOpen && (
            <div className="drawer-notice">
              This country is already marked <strong>{entry.status}</strong>. Under the one-person,
              one-country rule, claimed countries cannot be assigned to another delegate.
            </div>
          )}

          <div className="reader-section">
            <h3 className="reader-section__heading">Delegation Brief</h3>
            <p>{entry.notes || 'Curated delegation within this committee topic group.'}</p>
          </div>

          {(entry.topics || []).length > 0 && (
            <div className="reader-section">
              <h3 className="reader-section__heading">Relevant Keywords</h3>
              <div className="committee-card__tags">
                {entry.topics.map((topic) => (
                  <span key={topic} className="tag">
                    {topic}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="reader-section">
            <h3 className="reader-section__heading">Allocation Policy</h3>
            <p>
              Each delegate may hold exactly one country across the conference. Final confirmations
              are sent manually by the Secretariat at{' '}
              <a
                href={`mailto:${config.site.secretariatEmail}`}
                style={{ color: 'var(--burgundy)', textDecoration: 'underline' }}
              >
                {config.site.secretariatEmail}
              </a>
              .
            </p>
          </div>
        </div>

        <div className="drawer-footer">
          <button type="button" className="btn btn--ghost btn--sm" onClick={onClose}>
            Back to Matrix
          </button>
          {isOpen && registrationOpen ? (
            <button
              type="button"
              className="btn btn--primary btn--sm"
              id="proceed-to-register-btn"
              onClick={() => onProceedToRegister(entry)}
            >
              Continue to Register
              <ArrowRight size={14} />
            </button>
          ) : isOpen && googleFormUrl ? (
            <a
              href={googleFormUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn--primary btn--sm"
            >
              Request via Google Form
              <ExternalLink size={14} />
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
