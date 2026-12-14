export function BrandMark({ className = 'h-7 w-7' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#1A221D" />
      <rect
        x="4"
        y="4"
        width="56"
        height="56"
        rx="12"
        fill="none"
        stroke="#2F5D4A"
        strokeWidth="2.2"
      />
      <rect x="16" y="47" width="32" height="3.5" rx="1.75" fill="#B57B45" />
      <text
        x="32"
        y="37"
        textAnchor="middle"
        fontFamily="Fraunces, Georgia, serif"
        fontSize="24"
        fontWeight="600"
        letterSpacing="-0.5"
        fill="#F4F5F0"
      >
        P
        <tspan fill="#B57B45" fontSize="20">
          &amp;
        </tspan>
        K
      </text>
    </svg>
  );
}
