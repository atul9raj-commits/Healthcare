import React, { useState } from 'react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackIcon?: string;
  fallbackTitle?: string;
  fallbackCode?: string;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackIcon = 'local_hospital',
  fallbackTitle = 'Clinical Bay View',
  fallbackCode = 'KGP-BAY',
}) => {
  const [failed, setFailed] = useState(!src);

  if (failed || !src) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#171c1e] via-[#1b2022] to-[#003642]/70 text-[#8bd1e8] ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 200 120"
          preserveAspectRatio="none"
        >
          <defs>
            <pattern id="grid-clinical" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#6bd7da" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="200" height="120" fill="url(#grid-clinical)" />
          <path
            d="M 10 60 L 45 60 L 58 34 L 72 86 L 85 52 L 96 60 L 190 60"
            fill="none"
            stroke="#95d3be"
            strokeWidth="1.5"
          />
        </svg>
        <span className="material-symbols-outlined relative z-10 text-[30px] text-[#6bd7da]">
          {fallbackIcon}
        </span>
        <span className="relative z-10 mt-1 text-xs font-semibold tracking-wide text-[#dfe3e6]">
          {fallbackTitle}
        </span>
        <span className="relative z-10 mt-0.5 font-mono text-[10px] text-[#95d3be]">
          {fallbackCode}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
