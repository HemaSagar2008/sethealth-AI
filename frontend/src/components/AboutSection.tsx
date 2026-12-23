import React from 'react';
import { Shield, HeartPulse, FileCheck2, Lock } from 'lucide-react';

const PRINCIPLES = [
  {
    icon: Shield,
    title: 'Clear Medical Boundaries',
    description:
      'SetHealth AI never diagnoses conditions, prescribes medicines, or replaces consultation with a qualified doctor.',
  },
  {
    icon: FileCheck2,
    title: 'Official Health Sources',
    description:
      'Health explanations reference public portals from WHO, ICMR, and the Ministry of Health and Family Welfare.',
  },
  {
    icon: HeartPulse,
    title: 'Validated Measurements',
    description:
      'Health forms verify units and realistic clinical bounds before calculating indicators or sending data to models.',
  },
  {
    icon: Lock,
    title: 'Privacy by Design',
    description:
      'Role-based access controls, protected backend APIs, and public research datasets keep user safety central.',
  },
];

export const AboutSection: React.FC = () => {
  return (
    <section id="about" className="section">
      <div className="container about-grid">
        <div>
          <span className="section-label">About SetHealth AI</span>
          <h2 className="section-title">
            Responsible AI support designed for everyday preventive health
          </h2>
          <p className="about-lead">
            Too much online health information is confusing, alarmist, or
            unverified. SetHealth AI brings structured self-assessment, simple
            explanations, Indian lifestyle guidance, and doctor discovery into
            one trustworthy platform.
          </p>
          <p className="about-lead">
            We are building SetHealth AI in transparent phases — starting with
            this frontend foundation and expanding to authenticated dashboards,
            FastAPI + PostgreSQL storage, a recall-focused Type 2 diabetes
            screening model, and a secure backend AI assistant.
          </p>
        </div>

        <div className="principles-list">
          {PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.title} className="principle-card">
                <div className="icon-box" aria-hidden="true">
                  <Icon size={21} />
                </div>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
