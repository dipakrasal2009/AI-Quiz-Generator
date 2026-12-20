import { createContext, useCallback, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export const ToastContext = createContext(null);

let toastIdCounter = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4200) => {
      const id = ++toastIdCounter;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = {
    success: (msg, duration) => showToast(msg, 'success', duration),
    error: (msg, duration) => showToast(msg, 'error', duration ?? 5500),
    info: (msg, duration) => showToast(msg, 'info', duration),
    warning: (msg, duration) => showToast(msg, 'warning', duration ?? 5000),
  };

  const getStyle = (type) => {
    switch (type) {
      case 'success':
        return {
          wrap: 'border-emerald-500/35 bg-slate-900/95 text-emerald-200',
          icon: <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />,
        };
      case 'error':
        return {
          wrap: 'border-rose-500/35 bg-slate-900/95 text-rose-200',
          icon: <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" />,
        };
      case 'warning':
        return {
          wrap: 'border-amber-500/35 bg-slate-900/95 text-amber-200',
          icon: <AlertCircle className="h-5 w-5 shrink-0 text-amber-400" />,
        };
      default:
        return {
          wrap: 'border-cyan-500/35 bg-slate-900/95 text-cyan-100',
          icon: <Info className="h-5 w-5 shrink-0 text-cyan-400" />,
        };
    }
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0">
        {toasts.map((t) => {
          const style = getStyle(t.type);
          return (
            <div
              key={t.id}
              role="alert"
              className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 shadow-2xl backdrop-blur-xl transition-all ${style.wrap}`}
            >
              {style.icon}
              <p className="flex-1 text-sm leading-snug">{t.message}</p>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
