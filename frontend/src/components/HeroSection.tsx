import React from 'react';
import { ArrowRight, ShieldCheck, BookOpenCheck, Activity } from 'lucide-react';
import heroIllustration from '../assets/hero-healthcare-ai.jpg';
import { LiveWeatherWidget } from './LiveWeatherWidget';
import { useLanguage } from '../lib/i18n';

interface HeroSectionProps {
  onStartHealthCheck: () => void;
  onOpenSymptomChecker: () => void;
  onOpenAssistant: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onStartHealthCheck,
  onOpenSymptomChecker,
  onOpenAssistant,
}) => {
  const { t } = useLanguage();

  return (
    <section id="home" className="hero">
      <div className="container">
        <div className="hero-grid">
          <div>
            <p className="hero-tagline">{t.heroTagline}</p>
            <h1 className="hero-title">{t.heroTitle}</h1>
            <p className="hero-description">{t.heroDesc}</p>

            <div className="hero-cta-row">
              <button
                id="hero-start-health-check"
                type="button"
                className="btn btn-primary"
                onClick={onStartHealthCheck}
              >
                {t.startHealthCheck}
                <ArrowRight size={17} aria-hidden="true" />
              </button>
              <button
                id="hero-open-symptom-checker"
                type="button"
                className="btn btn-secondary"
                onClick={onOpenSymptomChecker}
              >
                {t.symptomChecker}
              </button>
              <button
                id="hero-open-assistant"
                type="button"
                className="btn btn-ghost"
                onClick={onOpenAssistant}
              >
                {t.aiAssistant}
              </button>
            </div>

            <div className="hero-trust-row">
              <span className="hero-trust-item">
                <ShieldCheck size={17} aria-hidden="true" />
                Educational &amp; Non-Diagnostic
              </span>
              <span className="hero-trust-item">
                <BookOpenCheck size={17} aria-hidden="true" />
                WHO, ICMR &amp; MoHFW Links
              </span>
              <span className="hero-trust-item">
                <Activity size={17} aria-hidden="true" />
                64-Condition PDF Reference
              </span>
            </div>
          </div>

          <div className="hero-visual-wrap">
            <div className="hero-image-frame">
              <img
                src={heroIllustration}
                alt="Doctor standing beside a clean digital health interface showing heart pulse, wellness gauge, and verification shield"
              />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 28 }}>
          <LiveWeatherWidget compact />
        </div>
      </div>
    </section>
  );
};
