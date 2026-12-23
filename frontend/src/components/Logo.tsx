import React from 'react';

interface LogoProps {
  inverted?: boolean;
}

export const Logo: React.FC<LogoProps> = ({ inverted = false }) => {
  return (
    <span className="logo-link" aria-label="SetHealth AI Home">
      <svg
        className="logo-mark"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect
          width="40"
          height="40"
          rx="10"
          fill={inverted ? '#FFFFFF' : '#1677D2'}
        />
        <path
          d="M20 7.5L10.5 11.7V19.6C10.5 25.4 14.5 30.8 20 32.5C25.5 30.8 29.5 25.4 29.5 19.6V11.7L20 7.5Z"
          fill={inverted ? '#1677D2' : '#FFFFFF'}
          fillOpacity="0.16"
          stroke={inverted ? '#1677D2' : '#FFFFFF'}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M13.2 20.4H16.3L18.1 15.8L20.8 24.4L22.8 18.6L24.1 20.4H26.8"
          stroke={inverted ? '#1677D2' : '#FFFFFF'}
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="logo-wordmark"
        style={{ color: inverted ? '#FFFFFF' : undefined }}
      >
        SetHealth <span style={{ color: inverted ? '#7CC4FA' : undefined }}>AI</span>
      </span>
    </span>
  );
};
