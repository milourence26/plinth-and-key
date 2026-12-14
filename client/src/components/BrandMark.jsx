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
        stroke="#B57B45"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <text
        x="21"
        y="29"
        textAnchor="middle"
        fontFamily="'DM Sans', system-ui, sans-serif"
        fontSize="21"
        fontWeight="700"
        fill="#F4F5F0"
      >
        P
      </text>
      <text
        x="44"
        y="50"
        textAnchor="middle"
        fontFamily="'DM Sans', system-ui, sans-serif"
        fontSize="21"
        fontWeight="500"
        fill="#DCE3DC"
      >
        K
      </text>
    </svg>
  );
}

export function BrandWordmark({ size = 'md' }) {
  const isSm = size === 'sm';
  return (
    <span className="inline-flex items-baseline whitespace-nowrap select-none">
      <span
        className={`font-sans font-bold uppercase tracking-[0.14em] text-[#1A221D] transition-colors duration-200 group-hover:text-[#2F5D4A] ${
          isSm ? 'text-[13px]' : 'text-[13px] sm:text-[15px]'
        }`}
      >
        Plinth
      </span>
      <span
        className={`mx-1 font-serif font-normal leading-none text-[#2F5D4A] ${
          isSm ? 'text-[20px]' : 'text-[20px] sm:text-[24px]'
        }`}
      >
        &amp;
      </span>
      <span
        className={`font-sans font-normal uppercase tracking-[0.16em] text-[#5E6B61] transition-colors duration-200 group-hover:text-[#1A221D] ${
          isSm ? 'text-[13px]' : 'text-[13px] sm:text-[15px]'
        }`}
      >
        Key
      </span>
    </span>
  );
}
