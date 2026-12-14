export function BrandMark({ className = 'h-8 w-8' }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect width="64" height="64" rx="15" fill="#1A221D" />
      <line
        x1="17"
        y1="47"
        x2="47"
        y2="17"
        stroke="#4E9A7B"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <text
        x="21"
        y="30"
        textAnchor="middle"
        fontFamily="'Fraunces', Georgia, serif"
        fontSize="22"
        fontWeight="600"
        fill="#F4F5F0"
      >
        P
      </text>
      <text
        x="44"
        y="50"
        textAnchor="middle"
        fontFamily="'Fraunces', Georgia, serif"
        fontSize="22"
        fontWeight="500"
        fill="#CFE0D6"
      >
        K
      </text>
    </svg>
  );
}
