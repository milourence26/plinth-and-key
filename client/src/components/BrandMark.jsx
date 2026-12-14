export function BrandMark({ className = 'h-8 w-8' }) {
  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex select-none items-center justify-center overflow-hidden rounded-[10px] bg-gradient-to-br from-[#233028] to-[#161D19] shadow-[0_2px_8px_-2px_rgba(26,34,29,0.35)] ring-1 ring-inset ring-white/10 ${className}`}
    >
      <span className="font-serif text-[13px] font-medium leading-none tracking-[-0.04em] text-[#F4F5F0]">
        P<span className="mx-[0.5px] italic text-[#D29B66]">&amp;</span>K
      </span>
      <span className="absolute bottom-[4px] h-[2px] w-4 rounded-full bg-[#B57B45]/90" />
    </span>
  );
}
