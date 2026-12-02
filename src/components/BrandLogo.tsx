"use client";

import React from "react";

interface BrandLogoProps {
  variant?: "light" | "dark";
  className?: string;
}

export function BrandLogo({ variant = "light", className = "h-10" }: BrandLogoProps) {
  const teal = "#1D7F7E";
  const textColor = variant === "light" ? "#FFFFFF" : teal;
  const iconColor = variant === "light" ? "#2DD4BF" : teal;

  return (
    <svg
      viewBox="0 0 280 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Lina literie"
    >
      {/* Icône lit stylisé & nuages */}
      <path
        d="M78 14H86V22C112 16 168 16 194 22V14H202V48C197 44 191 44 186 48C178 33 153 31 144 45C136 39 124 41 119 48C113 44 105 45 101 50C95 45 84 45 78 50V14Z"
        fill={iconColor}
      />

      {/* Texte "Lina" (gras) */}
      <text
        x="42"
        y="76"
        fill={textColor}
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontSize="31"
        fontWeight="800"
        letterSpacing="0.5"
      >
        Lina
      </text>

      {/* Texte "literie" (fin) */}
      <text
        x="118"
        y="76"
        fill={textColor}
        fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
        fontSize="31"
        fontWeight="300"
        letterSpacing="1"
      >
        literie
      </text>

      {/* Arc inférieur */}
      <path
        d="M22 91C88 81 192 81 258 91"
        stroke={iconColor}
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}