"use client";

import { useId } from "react";

interface CareerNovaLogoProps {
  /** Pixel height/width of the icon mark. Wordmark scales proportionally. */
  size?: number;
  /** Render only the gradient C + nova star emblem. */
  iconOnly?: boolean;
  /** Show the "AI" accent suffix after "CareerNova". */
  showAi?: boolean;
  /** Force light-text wordmark when placed on dark surfaces. */
  inverted?: boolean;
  className?: string;
}

export function CareerNovaLogo({
  size = 34,
  iconOnly = false,
  showAi = true,
  inverted = false,
  className = "",
}: CareerNovaLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradArc = `cn-arc-${uid}`;
  const gradStar = `cn-star-${uid}`;
  const gradText = `cn-text-${uid}`;

  const fontSize = Math.round(size * 0.56);
  const gap = Math.round(size * 0.28);

  return (
    <span
      className={`cn-logo ${inverted ? "cn-logo-inverted" : ""} ${className}`.trim()}
      style={{ display: "inline-flex", alignItems: "center", gap: `${gap}px`, lineHeight: 1 }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        style={{ flexShrink: 0, display: "block" }}
      >
        <defs>
          <linearGradient id={gradArc} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="38%" stopColor="#4F7CFF" />
            <stop offset="72%" stopColor="#8B5CF6" />
            <stop offset="100%" stopColor="#EC4899" />
          </linearGradient>
          <linearGradient id={gradStar} x1="40" y1="8" x2="58" y2="26" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="55%" stopColor="#4F7CFF" />
            <stop offset="100%" stopColor="#A855F7" />
          </linearGradient>
        </defs>
        {/* Bold sweeping crescent C arc */}
        <path
          d="M41.2 18.2C37.6 15.6 33.2 14 28.4 14C16.8 14 7.4 23.4 7.4 35C7.4 46.6 16.8 56 28.4 56C36.6 56 43.7 51.3 47.2 44.4"
          stroke={`url(#${gradArc})`}
          strokeWidth="11.5"
          strokeLinecap="round"
        />
        {/* Crisp subtle inner highlight shimmer on C arc */}
        <path
          d="M36 16.2C33.6 15.1 31.1 14.5 28.4 14.5C17.1 14.5 7.9 23.7 7.9 35"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Tilted 4-point nova star nestled in upper-right opening */}
        <g transform="translate(49 17) rotate(12)">
          <path
            d="M0 -11.5C0.7 -3.4 3.4 -0.7 11.5 0C3.4 0.7 0.7 3.4 0 11.5C-0.7 3.4 -3.4 0.7 -11.5 0C-3.4 -0.7 -0.7 -3.4 0 -11.5Z"
            fill={`url(#${gradStar})`}
          />
          <circle cx="0" cy="0" r="1.6" fill="#FFFFFF" fillOpacity="0.88" />
        </g>
        {/* Tiny secondary accent sparkle */}
        <circle cx="53.5" cy="30" r="2.2" fill={`url(#${gradText})`} opacity="0" />
      </svg>
      {!iconOnly && (
        <span
          className="cn-logo-wordmark"
          style={{
            fontSize: `${fontSize}px`,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            whiteSpace: "nowrap",
            display: "inline-flex",
            alignItems: "baseline",
            gap: "0.24em",
          }}
        >
          <span className="cn-logo-name">CareerNova</span>
          {showAi && (
            <span
              className="cn-logo-ai"
              style={{
                fontSize: "0.78em",
                fontWeight: 800,
                letterSpacing: "-0.01em",
              }}
            >
              AI
            </span>
          )}
        </span>
      )}
    </span>
  );
}
