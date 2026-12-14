import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const fallbackToast = {
  toast: null,
  showToast: () => {},
  dismissToast: () => {},
};

const ToastContext = createContext(fallbackToast);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timerRef = useRef(null);
  const idRef = useRef(0);

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => clearTimer, []);

  const dismissToast = useCallback(() => {
    clearTimer();
    setToast(null);
  }, []);

  const showToast = useCallback((message, tone = 'success', durationMs = 3500) => {
    clearTimer();
    const id = ++idRef.current;
    setToast({ id, message, tone });
    timerRef.current = setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
      timerRef.current = null;
    }, durationMs);
  }, []);

  const value = useMemo(
    () => ({ toast, showToast, dismissToast }),
    [toast, showToast, dismissToast]
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

export function useToast() {
  return useContext(ToastContext);
}
