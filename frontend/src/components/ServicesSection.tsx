import React from 'react';
import {
  Activity,
  MessageSquareHeart,
  Utensils,
  ShieldCheck,
  Stethoscope,
  LayoutDashboard,
  ArrowRight,
} from 'lucide-react';

interface ServicesSectionProps {
  onStartHealthCheck: () => void;
  onOpenSymptomChecker: () => void;
  onOpenAssistant: () => void;
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

export const ServicesSection: React.FC<ServicesSectionProps> = ({
  onStartHealthCheck,
  onOpenSymptomChecker,
  onOpenAssistant,
  onOpenAuth,
}) => {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const services = [
    {
      icon: Activity,
      title: 'Type 2 Diabetes Risk Check',
      badge: 'ML Model Live',
      ready: true,
      description:
        'Calibrated Logistic Regression screening trained on the public Pima Indians Diabetes dataset with recall priority (88.9% test recall at the low/medium cutoff).',
      actionLabel: 'Start Risk Check',
      onClick: onStartHealthCheck,
    },
    {
      icon: ShieldCheck,
      title: 'Disease & Symptom Reference',
      badge: '64 Conditions Live',
      ready: true,
      description:
        'Red-flag-first symptom comparison backed by the uploaded SetHealth AI Disease & Symptom Reference Guide across 9 body-system categories.',
      actionLabel: 'Compare Symptoms',
      onClick: onOpenSymptomChecker,
    },
    {
      icon: MessageSquareHeart,
      title: 'AI Health Assistance Bot',
      badge: 'Live · PDF Grounded',
      ready: true,
      description:
        'Educational healthcare chatbot with emergency 112/108 detection, 64-condition PDF grounding, saved history, and server-side Gemini/OpenAI proxy.',
      actionLabel: 'Open AI Assistant',
      onClick: onOpenAssistant,
    },
    {
      icon: Utensils,
      title: 'Indian Food & Lifestyle Tips',
      badge: 'Live in Dashboard',
      ready: true,
      description:
        'Balanced vegetarian and non-vegetarian Indian meal ideas, sleep hygiene, hydration, and activity tips with allergy flagging — never claiming to cure disease.',
      actionLabel: 'Sign In for Tips',
      onClick: () => onOpenAuth('signup'),
    },
    {
      icon: Stethoscope,
      title: 'Doctor Directory & Booking',
      badge: 'Demo Records Live',
      ready: true,
      description:
        'Search sample practitioners by specialty and city, submit persistent appointment requests, and manage approval statuses from the Admin panel.',
      actionLabel: 'Browse Directory',
      onClick: () => scrollTo('doctors'),
    },
    {
      icon: LayoutDashboard,
      title: 'Personal & Admin Dashboards',
      badge: 'RBAC Live',
      ready: true,
      description:
        'Separate role-based accounts for users to track assessments and saved chats, and for admins to manage users, references, appointments, and system stats.',
      actionLabel: 'Open Account',
      onClick: () => onOpenAuth('login'),
    },
  ];

  return (
    <section id="services" className="section section-alt">
      <div className="container">
        <div className="section-header centered">
          <span className="section-label">Healthcare Services</span>
          <h2 className="section-title">
            Practical tools for informed health decisions
          </h2>
          <p className="section-subtitle">
            Each module is engineered around clear validation, honest phase
            readiness, and safe clinical escalation when needed.
          </p>
        </div>

        <div className="services-grid">
          {services.map((service) => {
            const Icon = service.icon;
            return (
              <article key={service.title} className="service-card">
                <div className="service-card-top">
                  <div className="icon-box" aria-hidden="true">
                    <Icon size={21} />
                  </div>
                  <span className={`phase-tag ${service.ready ? 'ready' : ''}`}>
                    {service.badge}
                  </span>
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <button
                  type="button"
                  className="service-action"
                  onClick={service.onClick}
                >
                  {service.actionLabel}
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </article>
            );
          })}
        </div>

        <div id="health-check" className="risk-legend-row" aria-label="Risk category color guide">
          <div className="risk-legend-card">
            <span className="status-dot low" aria-hidden="true" />
            <div>
              <h4>Low Estimated Risk</h4>
              <p>Maintain preventive habits and routine check-ups with your physician.</p>
            </div>
          </div>
          <div className="risk-legend-card">
            <span className="status-dot medium" aria-hidden="true" />
            <div>
              <h4>Medium Estimated Risk</h4>
              <p>Discuss lifestyle adjustments and screening follow-up at your next visit.</p>
            </div>
          </div>
          <div className="risk-legend-card">
            <span className="status-dot high" aria-hidden="true" />
            <div>
              <h4>High Estimated Risk</h4>
              <p>Schedule a prompt clinical assessment and lab confirmation with a doctor.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
