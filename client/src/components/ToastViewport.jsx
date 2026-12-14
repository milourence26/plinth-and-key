import { CheckCircle2, LogOut, X } from 'lucide-react';
import { useToast } from '../context/ToastContext.jsx';

export function ToastViewport() {
  const { toast, dismissToast } = useToast();

  if (!toast) return null;

  const isSuccess = toast.tone === 'success';

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center sm:inset-x-auto sm:bottom-5 sm:right-5 sm:max-w-sm sm:justify-end">
      <div
        key={toast.id}
        role="status"
        aria-live="polite"
        className="animate-card-rise pointer-events-auto flex items-center gap-3 rounded-2xl border border-[#27342C] bg-[#1A221D] px-4 py-3 text-sm text-[#F4F5F0] shadow-[0_18px_40px_-16px_rgba(26,34,29,0.45)]"
      >
        <span
          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
            isSuccess ? 'bg-[#2F5D4A] text-white' : 'bg-[#B57B45]/25 text-[#E8C49B]'
          }`}
        >
          {isSuccess ? <CheckCircle2 className="h-4 w-4" /> : <LogOut className="h-3.5 w-3.5" />}
        </span>

        <span className="text-xs font-medium leading-snug text-white">{toast.message}</span>

        <button
          type="button"
          onClick={dismissToast}
          aria-label="Dismiss notification"
          className="ml-1 rounded-full p-1 text-[#B6C2B9] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
