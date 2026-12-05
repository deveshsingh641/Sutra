import React from "react";

interface BrandMarkProps {
  size?: "sm" | "md";
}

/**
 * Geometric Sutra emblem: two linked nodes joined by a connecting thread.
 */
export function BrandMark({ size = "md" }: BrandMarkProps) {
  const boxClass =
    size === "sm"
      ? "w-7 h-7 rounded-lg"
      : "w-8 h-8 rounded-xl";

  return (
    <div
      className={`${boxClass} bg-gradient-to-br from-[#0032FF] to-[#0021aa] text-white flex items-center justify-center shadow-xs shrink-0`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        className={size === "sm" ? "w-4 h-4" : "w-[18px] h-[18px]"}
      >
        <path
          d="M7 16.5C7 12.2 17 11.8 17 7.5"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <circle cx="7" cy="16.5" r="2.6" fill="currentColor" />
        <circle
          cx="17"
          cy="7.5"
          r="2.6"
          fill="#E8EEFF"
          stroke="currentColor"
          strokeWidth="1.4"
        />
      </svg>
    </div>
  );
}
