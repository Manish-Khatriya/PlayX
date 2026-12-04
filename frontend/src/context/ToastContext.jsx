import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'success', duration = 3200) => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 shadow-card-hover backdrop-blur-md transition-all ${
              t.type === 'error'
                ? 'border-rose-200 bg-white text-rose-800 dark:border-rose-500/40 dark:bg-[#23121A] dark:text-rose-200'
                : t.type === 'info'
                ? 'border-playx-pale bg-white text-playx-deep dark:border-[#7C3AED]/45 dark:bg-[#19132B] dark:text-[#DDD6FE]'
                : 'border-emerald-200 bg-white text-emerald-800 dark:border-emerald-500/40 dark:bg-[#10241D] dark:text-emerald-200'
            }`}
          >
            {t.type === 'error' ? (
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-500 dark:text-rose-400" />
            ) : t.type === 'info' ? (
              <Info className="h-5 w-5 shrink-0 text-playx-primary dark:text-[#A78BFA]" />
            ) : (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500 dark:text-emerald-400" />
            )}
            <p className="text-sm font-semibold flex-1">{t.message}</p>
            <button
              onClick={() => removeToast(t.id)}
              className="text-playx-muted hover:text-playx-text dark:text-white/60 dark:hover:text-white"
              aria-label="Close notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
