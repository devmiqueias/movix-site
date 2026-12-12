import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

interface ToastItem {
  id: string;
  body: string;
}

const ToastContext = createContext<(msg: string, id?: string) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = useCallback((body: string, uniqueId?: string) => {
    const id = uniqueId || String(Date.now() + Math.random());
    setToasts((prev) => [...prev.filter((t) => t.id !== id), { id, body }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toasts.length > 0 && (
        <div className="mx-toast-stack" role="status" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className="mx-toast">
              {t.body}
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
