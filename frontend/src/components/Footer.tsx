import React from 'react';
import { Logo } from './Logo';
import { MEDICAL_DISCLAIMER, OFFICIAL_HEALTH_REFERENCES } from '../data/siteContent';

interface FooterProps {
  onOpenLegal: (tab: 'privacy' | 'disclaimer') => void;
  onStartHealthCheck: () => void;
  onOpenAssistant: () => void;
}

const CURRENT_YEAR = new Date().getFullYear();

export const Footer: React.FC<FooterProps> = ({
  onOpenLegal,
  onStartHealthCheck,
  onOpenAssistant,
}) => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <Logo inverted />
            <p>
              Your Personal AI Health Assistance Platform. Built for educational
              clarity, preventive awareness, and safer doctor conversations.
            </p>
          </div>

          <div>
            <h4>Platform</h4>
            <ul className="footer-links">
              <li><a href="#home">Home</a></li>
              <li><a href="#about">About</a></li>
              <li><a href="#services">Services</a></li>
              <li>
                <button type="button" onClick={onStartHealthCheck}>
                  Start Health Check
                </button>
              </li>
              <li>
                <button type="button" onClick={onOpenAssistant}>
                  AI Assistant Preview
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4>Official Portals</h4>
            <ul className="footer-links">
              {OFFICIAL_HEALTH_REFERENCES.map((ref) => (
                <li key={ref.id}>
                  <a href={ref.url} target="_blank" rel="noopener noreferrer">
                    {ref.shortOrg}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4>Trust &amp; Legal</h4>
            <ul className="footer-links">
              <li>
                <button type="button" onClick={() => onOpenLegal('privacy')}>
                  Privacy Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onOpenLegal('disclaimer')}>
                  Medical Disclaimer
                </button>
              </li>
              <li><a href="#doctors">Demo Doctors Notice</a></li>
              <li><a href="#contact">Contact</a></li>
            </ul>
          </div>
        </div>

        <div className="footer-disclaimer" role="note">
          <strong>Medical Disclaimer:</strong> {MEDICAL_DISCLAIMER}
        </div>

        <div className="footer-bottom">
          <span>&copy; {CURRENT_YEAR} SetHealth AI. Full-Stack Educational Platform.</span>
          <span>Emergency in India: Call 112 or 108</span>
        </div>
      </div>
    </footer>
  );
};
