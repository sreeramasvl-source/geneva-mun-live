import React from 'react';
import config from '../config/conferenceConfig.json';

export default function Footer({ onNavigate, siteSettings }) {
  const handleClick = (e, path) => {
    e.preventDefault();
    onNavigate(path);
  };

  const visibleNav = config.navigation.filter((item) => {
    if (item.requiresFlag === 'showRegistration') {
      return Boolean(siteSettings?.registration_open);
    }
    return true;
  });

  const matrixPublic = Boolean(siteSettings?.matrix_public);

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__grid">
          <div>
            <p className="brand__wordmark" style={{ margin: '0 0 0.35rem' }}>
              {config.site.wordmark}
            </p>
            <p
              className="script-accent"
              style={{ margin: '0 0 0.85rem', fontSize: '1.35rem', color: 'var(--burgundy)' }}
            >
              {config.site.tagline}
            </p>
            <p
              style={{
                margin: 0,
                fontSize: '0.84rem',
                color: 'var(--ink-muted)',
                fontFamily: 'var(--font-ui)',
                maxWidth: '42ch',
                lineHeight: 1.55
              }}
            >
              Dates: {config.site.dates}
              <br />
              Venue: {config.site.venue}
              <br />
              Secretariat:{' '}
              <a
                href={`mailto:${config.site.secretariatEmail}`}
                style={{ color: 'var(--burgundy)', textDecoration: 'underline', textUnderlineOffset: '2px' }}
              >
                {config.site.secretariatEmail}
              </a>
            </p>
          </div>

          <div>
            <h3 className="footer-heading">Conference</h3>
            <ul className="footer-list">
              {visibleNav.map((item) => (
                <li key={item.path}>
                  <a href={item.path} onClick={(e) => handleClick(e, item.path)}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="footer-heading">Committees &amp; Prep</h3>
            <ul className="footer-list">
              {config.committees.map((c) => (
                <li key={c.id}>
                  <a
                    href={`/prep-hub?tab=${matrixPublic ? 'matrix' : 'guides'}&committee=${c.id}`}
                    onClick={(e) =>
                      handleClick(e, `/prep-hub?tab=${matrixPublic ? 'matrix' : 'guides'}&committee=${c.id}`)
                    }
                  >
                    {c.shortName} — {matrixPublic ? 'Matrix & Guide' : 'Background Guide'}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="site-footer__bottom">
          <span>
            &copy; {new Date().getFullYear()} {config.site.wordmark}. {config.site.edition}.
          </span>
          <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <span>
              Map geometry via Natural Earth (1:110m). Archival photography credited to Wikimedia Commons contributors.
            </span>
            <a
              href="/admin"
              id="footer-admin-link"
              onClick={(e) => handleClick(e, '/admin')}
              style={{ color: 'var(--ink-muted)', textDecoration: 'underline', textUnderlineOffset: '2px' }}
            >
              Secretariat Admin
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}
