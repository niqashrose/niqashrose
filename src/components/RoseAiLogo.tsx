import { useId } from 'react';

interface RoseAiLogoProps {
  size?: number;
  className?: string;
}

export function RoseAiLogo({ size = 28, className = '' }: RoseAiLogoProps) {
  const uid = useId().replace(/:/g, '');
  const gradPrimary = `rose-ai-grad-${uid}`;
  const gradCore = `rose-ai-core-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradPrimary} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="48%" stopColor="#06B6D4" />
          <stop offset="82%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id={gradCore} x1="12" y1="10" x2="28" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E0F2FE" />
          <stop offset="50%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#818CF8" />
        </linearGradient>
      </defs>

      {/* Faceted Pentagon Crest matching Trade With Rose brand geometry */}
      <polygon
        points="20,2.5 36.5,14 30.2,34.5 9.8,34.5 3.5,14"
        fill="#050D24"
        fillOpacity="0.92"
        stroke={`url(#${gradPrimary})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Geometric Rose Petal Crest */}
      <path
        d="M20 9.5C23.6 12.2 26.8 15.6 26.8 20.1C26.8 24.4 23.8 28 20 29.2C16.2 28 13.2 24.4 13.2 20.1C13.2 15.6 16.4 12.2 20 9.5Z"
        fill={`url(#${gradPrimary})`}
        fillOpacity="0.22"
        stroke={`url(#${gradPrimary})`}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M12.5 16.5C15.6 16.5 18.2 18.6 20 22C21.8 18.6 24.4 16.5 27.5 16.5C26.4 22.8 23.4 27 20 28.8C16.6 27 13.6 22.8 12.5 16.5Z"
        fill={`url(#${gradPrimary})`}
        fillOpacity="0.34"
      />

      {/* Precision AI Neural Core Spark */}
      <path
        d="M20 13.2L21.9 18.1L26.8 20L21.9 21.9L20 26.8L18.1 21.9L13.2 20L18.1 18.1L20 13.2Z"
        fill={`url(#${gradCore})`}
      />
    </svg>
  );
}
