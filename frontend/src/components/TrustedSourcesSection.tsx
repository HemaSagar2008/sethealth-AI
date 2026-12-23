import React from 'react';
import { ExternalLink, ShieldCheck } from 'lucide-react';
import { OFFICIAL_HEALTH_REFERENCES } from '../data/siteContent';

export const TrustedSourcesSection: React.FC = () => {
  return (
    <section id="sources" className="section section-alt">
      <div className="container">
        <div className="section-header centered">
          <span className="section-label">WHO &amp; ICMR References</span>
          <h2 className="section-title">Trusted Health Sources</h2>
          <p className="section-subtitle">
            SetHealth AI aligns educational content with official public health
            institutions. Administrators can manage verified reference entries
            directly from the RBAC Admin Panel without fabricating citations.
          </p>
        </div>

        <div className="sources-grid">
          {OFFICIAL_HEALTH_REFERENCES.map((ref) => (
            <article key={ref.id} className="source-card">
              <span className="source-org-badge">
                <ShieldCheck size={14} aria-hidden="true" />
                {ref.shortOrg}
              </span>
              <h3>{ref.title}</h3>
              <p>{ref.summary}</p>
              <div className="source-meta">
                <span>{ref.lastVerified}</span>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="source-link"
                >
                  Visit Portal
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
