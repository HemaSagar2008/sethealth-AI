import React from 'react';
import { CheckCircle2, MessageSquare } from 'lucide-react';
import assistantVisual from '../assets/ai-assistant-visual.jpg';

interface AssistantIntroSectionProps {
  onOpenAssistant: () => void;
}

const CAPABILITIES = [
  'Explains common health terms, blood pressure, fasting glucose, and HbA1c in plain language.',
  'Summarizes general healthy lifestyle habits and balanced Indian meal suggestions.',
  'Helps you prepare clear questions for your next appointment with a qualified doctor.',
  'Uses a secure backend API (Phase 6) — API keys never touch the browser.',
];

export const AssistantIntroSection: React.FC<AssistantIntroSectionProps> = ({
  onOpenAssistant,
}) => {
  return (
    <section id="ai-assistant" className="section">
      <div className="container assistant-grid">
        <div className="assistant-image-frame">
          <img
            src={assistantVisual}
            alt="Conversational health assistant card surrounded by a blue stethoscope wave, green leaf, and navy verification shield"
          />
        </div>

        <div>
          <span className="section-label">AI Health Assistant</span>
          <h2 className="section-title">
            Answers that stay clear, cautious, and educational
          </h2>
          <p className="section-subtitle">
            Designed like a modern chat companion specifically scoped for health
            literacy — never guessing a diagnosis or delaying urgent care.
          </p>

          <ul className="assistant-capabilities">
            {CAPABILITIES.map((item) => (
              <li key={item}>
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="safety-note">
            <strong>Built-in safety guardrails:</strong> The assistant cannot
            prescribe medicines, adjust doses, confirm a diagnosis, or replace a
            doctor. When the backend AI service is offline or not yet
            configured, it shows a safe fallback message.
          </div>

          <button
            id="assistant-section-cta"
            type="button"
            className="btn btn-primary"
            onClick={onOpenAssistant}
          >
            <MessageSquare size={17} aria-hidden="true" />
            Try Chat Interface Preview
          </button>
        </div>
      </div>
    </section>
  );
};
