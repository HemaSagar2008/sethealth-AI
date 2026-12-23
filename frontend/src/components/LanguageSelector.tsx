import React from 'react';
import { Globe } from 'lucide-react';
import { LANGUAGES, useLanguage, type LangCode } from '../lib/i18n';

interface LanguageSelectorProps {
  compact?: boolean;
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  compact = false,
}) => {
  const { lang, setLang } = useLanguage();

  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        backgroundColor: '#f4f8fc',
        border: '1px solid #d8e4f0',
        borderRadius: 8,
        padding: compact ? '4px 7px' : '6px 10px',
      }}
    >
      <Globe size={14} color="#1677d2" aria-hidden="true" />
      <select
        id={compact ? 'lang-select-compact' : 'lang-select'}
        aria-label="Select language"
        value={lang}
        onChange={(e) => setLang(e.target.value as LangCode)}
        style={{
          border: 'none',
          background: 'transparent',
          color: '#123b63',
          fontSize: compact ? '0.8rem' : '0.85rem',
          fontWeight: 600,
          cursor: 'pointer',
          outline: 'none',
        }}
      >
        {LANGUAGES.map((opt) => (
          <option key={opt.code} value={opt.code}>
            {opt.nativeLabel}
          </option>
        ))}
      </select>
    </div>
  );
};
