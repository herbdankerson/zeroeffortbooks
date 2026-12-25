import React from 'react';

interface ZebLogoProps {
  height?: number;
  dark?: boolean;
}

export const ZebLogo: React.FC<ZebLogoProps> = ({ height = 28, dark = false }) => {
  const width = Math.round((height * 112) / 32);
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 112 32"
      width={width}
      height={height}
      role="img"
      aria-label="ZeroEffortBooks"
    >
      <rect width="32" height="32" rx="7" fill="#1D5BFF" />
      <polygon fill="#FFFFFF" points="6.5,7.8 24.4,7.8 22.1,10.0 6.5,10.0" />
      <polygon fill="#FFFFFF" points="6.5,11.3 20.7,11.3 6.5,24.2 6.5,21.0 14.8,13.5 6.5,13.5" />
      <polygon fill="#FFFFFF" points="25.5,7.8 25.5,11.0 17.2,18.5 25.5,18.5 25.5,20.7 11.3,20.7" />
      <polygon fill="#FFFFFF" points="9.9,22.0 25.5,22.0 25.5,24.2 7.6,24.2" />
      <text
        x="41"
        y="24.5"
        fill={dark ? '#FFFFFF' : '#0B1B34'}
        fontFamily="'DM Sans', -apple-system, BlinkMacSystemFont, sans-serif"
        fontSize="25"
        fontWeight="700"
        letterSpacing="-0.6"
      >
        zeb
      </text>
    </svg>
  );
};
