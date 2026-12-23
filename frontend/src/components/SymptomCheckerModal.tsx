import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { SymptomCheckerPanel } from './SymptomCheckerPanel';

interface SymptomCheckerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAskAssistant?: (prompt: string) => void;
}

export const SymptomCheckerModal: React.FC<SymptomCheckerModalProps> = ({
  isOpen,
  onClose,
  onAskAssistant,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="symptom-modal-title"
    >
      <div className="modal-panel wide" style={{ maxWidth: 880 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 id="symptom-modal-title">Symptom Checker &amp; Disease Reference</h3>
            <p>
              Compare symptoms against all 64 conditions from the uploaded SetHealth AI Reference Guide
            </p>
          </div>
          <button
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close symptom checker"
          >
            <X size={20} />
          </button>
        </div>
        <div className="modal-body">
          <SymptomCheckerPanel
            onAskAssistant={
              onAskAssistant
                ? (prompt) => {
                    onClose();
                    onAskAssistant(prompt);
                  }
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
};
