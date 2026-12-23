import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";
interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastCtx {
  notify: (message: string, kind?: ToastKind) => void;
}

const Ctx = createContext<ToastCtx>({ notify: () => {} });

export function useToast() {
  return useContext(Ctx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const notify = useCallback(
    (message: string, kind: ToastKind = "success") => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t, { id, kind, message }]);
      window.setTimeout(() => remove(id), 3800);
    },
    [remove]
  );

  return (
    <Ctx.Provider value={{ notify }}>
      {children}
      <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2 no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-pop-in flex items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lg min-w-[260px] max-w-sm"
            style={{
              borderColor:
                t.kind === "success" ? "#bbf7d0" : t.kind === "error" ? "#fecaca" : "#fde68a",
            }}
          >
            {t.kind === "success" && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-green-600" />
            )}
            {t.kind === "error" && <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />}
            {t.kind === "info" && <Info className="h-5 w-5 shrink-0 text-amber-600" />}
            <p className="flex-1 text-sm text-stone-700">{t.message}</p>
            <button
              onClick={() => remove(t.id)}
              className="text-stone-400 hover:text-stone-600"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
