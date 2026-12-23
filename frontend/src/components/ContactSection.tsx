import React, { useState } from 'react';
import { Mail, MapPin, ShieldAlert, CheckCircle2 } from 'lucide-react';

interface ContactErrors {
  name?: string;
  email?: string;
  message?: string;
}

export const ContactSection: React.FC = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('General Feedback');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: ContactErrors = {};

    if (name.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Please enter a valid email address.';
    }
    if (message.trim().length < 10) {
      nextErrors.message = 'Please include a short message (at least 10 characters).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitted(true);
  };

  const resetForm = () => {
    setName('');
    setEmail('');
    setTopic('General Feedback');
    setMessage('');
    setErrors({});
    setSubmitted(false);
  };

  return (
    <section id="contact" className="section section-alt">
      <div className="container contact-grid">
        <div>
          <span className="section-label">Contact</span>
          <h2 className="section-title">Get in touch with SetHealth AI</h2>
          <p className="section-subtitle">
            Share feedback, report a UI issue, or ask about verified clinician
            onboarding as we build out the next phases.
          </p>

          <div className="contact-info-list">
            <div className="contact-info-item">
              <div className="icon-box" aria-hidden="true">
                <Mail size={20} />
              </div>
              <div>
                <h4>Support Channel</h4>
                <p>Backend email routing connects in Phase 4 (local validation active now).</p>
              </div>
            </div>
            <div className="contact-info-item">
              <div className="icon-box" aria-hidden="true">
                <MapPin size={20} />
              </div>
              <div>
                <h4>Region Focus</h4>
                <p>India — tailored for local units, foods, and MoHFW/ICMR portals.</p>
              </div>
            </div>
            <div className="contact-info-item">
              <div className="icon-box" aria-hidden="true">
                <ShieldAlert size={20} />
              </div>
              <div>
                <h4>Not for Medical Emergencies</h4>
                <p>Please do not submit urgent symptoms via this form. Call 112 or 108.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="form-card">
          {submitted ? (
            <div>
              <div className="alert-box alert-success" role="status">
                <CheckCircle2 size={18} aria-hidden="true" />
                <div>
                  <strong>Message validated locally (Phase 1 preview).</strong>{' '}
                  No data was sent to a server yet because the FastAPI backend
                  connects in Phase 4.
                </div>
              </div>
              <p style={{ fontSize: '0.92rem', color: '#486581', marginBottom: 18 }}>
                Thank you, <strong>{name}</strong>. Your inquiry under{' '}
                <strong>{topic}</strong> passed validation cleanly.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
              >
                Send Another Note
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="contact-name" className="form-label">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    className={`form-input ${errors.name ? 'invalid' : ''}`}
                    placeholder="e.g., Priya Sharma"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  {errors.name && <span className="form-error">{errors.name}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="contact-email" className="form-label">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    className={`form-input ${errors.email ? 'invalid' : ''}`}
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  {errors.email && <span className="form-error">{errors.email}</span>}
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="contact-topic" className="form-label">
                  Topic
                </label>
                <select
                  id="contact-topic"
                  className="form-select"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                >
                  <option>General Feedback</option>
                  <option>Health Check Form Question</option>
                  <option>Verified Doctor Onboarding</option>
                  <option>Privacy &amp; Safety Inquiry</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="contact-message" className="form-label">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  className={`form-textarea ${errors.message ? 'invalid' : ''}`}
                  placeholder="Write your feedback or question here (do not include sensitive patient records)."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                {errors.message && <span className="form-error">{errors.message}</span>}
              </div>

              <button
                id="contact-submit-btn"
                type="submit"
                className="btn btn-primary btn-block"
              >
                Validate &amp; Preview Message
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
