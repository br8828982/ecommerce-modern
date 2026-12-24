"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, XIcon } from "lucide-react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { AnimatePresence, motion } from "framer-motion";
import { BottomSheet } from "@/components/bottom-sheet";
import { startNavProgress } from "@/components/nav-progress";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register";
const AuthSheetContext = React.createContext<{ openAuth: (mode?: AuthMode, redirect?: string) => void }>({
  openAuth: () => {},
});
export const useAuthSheet = () => React.useContext(AuthSheetContext);

/**
 * Reddit-style Log In / Sign Up: no tabs. One view at a time with a
 * text link to switch ("New to My Store? Sign Up" / "Already have an
 * account? Log In"). Centred modal on desktop, bottom sheet on mobile,
 * same content either way. Email/Password are shared state, so typed
 * values carry across the switch. View switch is instant — no form
 * animation to ghost or jank on low-end phones; the only motion is
 * the modal/sheet entrance itself.
 * Social login is omitted entirely until real credentials exist
 * (no fake Google/Apple buttons).
 */
export function AuthSheetProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<AuthMode>("login");
  const redirectRef = React.useRef<string | undefined>(undefined);
  const router = useRouter();
  const qc = useQueryClient();
  const [form, setForm] = React.useState({ name: "", email: "", password: "" });
  const [error, setError] = React.useState("");

  const openAuth = React.useCallback((m: AuthMode = "login", redirect?: string) => {
    setMode(m);
    setError("");
    redirectRef.current = redirect;
    setOpen(true);
  }, []);
  const value = React.useMemo(() => ({ openAuth }), [openAuth]);

  const onSuccess = (message: string) => {
    qc.invalidateQueries();
    toast.success(message);
    setOpen(false);
    setError("");
    setForm({ name: "", email: "", password: "" });
    const redirect = redirectRef.current;
    redirectRef.current = undefined;
    if (redirect) {
      startNavProgress();
      router.push(redirect);
    }
  };

  const login = useMutation({
    mutationFn: () => api("/api/auth/login", { method: "POST", body: JSON.stringify({ email: form.email, password: form.password }) }),
    onSuccess: (d: any) => onSuccess(`Welcome, ${d.user.name}`),
    onError: (e: Error) => setError(e.message),
  });
  const register = useMutation({
    mutationFn: () => api("/api/auth/register", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => onSuccess("Account created"),
    onError: (e: Error) => setError(e.message),
  });
  const pending = login.isPending || register.isPending;
  const isRegister = mode === "register";
  const title = isRegister ? "Sign Up" : "Log In";

  const [isDesktop, setIsDesktop] = React.useState(false);
  React.useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  const closeAuth = React.useCallback(() => { setOpen(false); setError(""); }, []);
  React.useEffect(() => {
    if (!open || !isDesktop) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeAuth(); };
    document.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; document.removeEventListener("keydown", onKey); };
  }, [open, isDesktop, closeAuth]);

  const switchMode = (m: AuthMode) => { setMode(m); setError(""); };

  const formContent = (
    <div className="px-6 py-6 sm:px-8">
      {/* Desktop modal shows the title here; mobile sheet header shows it. */}
      <h2 className="mb-6 hidden text-2xl font-bold tracking-tight md:block">{title}</h2>

      {error && (
        <p role="alert" className="mb-4 rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
          {error}
        </p>
      )}

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          if (isRegister) register.mutate();
          else login.mutate();
        }}
      >
        {isRegister && (
          <AuthField id="auth-name" label="Full name" autoComplete="name" required
            value={form.name} onChange={(v) => setForm({ ...form, name: v })} />
        )}
        <AuthField id="auth-email" label="Email" type="email" autoComplete="email" required
          value={form.email} onChange={(v) => setForm({ ...form, email: v })} />
        <AuthField id="auth-password" label="Password" type="password" required
          autoComplete={isRegister ? "new-password" : "current-password"}
          minLength={isRegister ? 8 : undefined}
          hint={isRegister ? "Minimum 8 characters." : undefined}
          value={form.password} onChange={(v) => setForm({ ...form, password: v })} />

        <Button className="h-12 w-full rounded-full text-base font-semibold" disabled={pending}>
          {pending
            ? <><Loader2 className="animate-spin" /> {login.isPending ? "Logging in…" : "Creating…"}</>
            : title}
        </Button>
      </form>

      <p className="mt-6 text-sm">
        {isRegister ? (
          <>Already have an account?{" "}
            <button type="button" onClick={() => switchMode("login")}
              className="min-h-11 font-semibold text-primary hover:underline">Log In</button>
          </>
        ) : (
          <>New to My Store?{" "}
            <button type="button" onClick={() => switchMode("register")}
              className="min-h-11 font-semibold text-primary hover:underline">Sign Up</button>
          </>
        )}
      </p>
    </div>
  );

  return (
    <AuthSheetContext.Provider value={value}>
      {children}
      {isDesktop ? (
        createPortal(
          <AnimatePresence>
            {open && (
              <>
                <motion.div aria-hidden className="fixed inset-0 z-50 bg-black/50"
                  initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }} onClick={closeAuth} />
                <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center p-4">
                  <motion.div role="dialog" aria-modal="true" aria-label={title}
                    data-slot="auth-modal"
                    className="pointer-events-auto relative max-h-[90dvh] w-full max-w-[400px] overflow-y-auto rounded-3xl bg-background shadow-xl outline-none will-change-transform transform-gpu"
                    initial={{ opacity: 0, scale: 0.97, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98, y: 4 }}
                    transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}>
                    <button type="button" aria-label="Close" onClick={closeAuth}
                      className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-full opacity-70 transition-opacity hover:opacity-100 active:bg-muted motion-safe:active:scale-90">
                      <XIcon className="size-5" />
                    </button>
                    {formContent}
                  </motion.div>
                </div>
              </>
            )}
          </AnimatePresence>,
          document.body,
        )
      ) : (
        <BottomSheet open={open} onOpenChange={(o) => { setOpen(o); if (!o) setError(""); }}
          title={title} description={isRegister ? "Create your My Store account." : "Log in to My Store."}>
          {formContent}
        </BottomSheet>
      )}
    </AuthSheetContext.Provider>
  );
}

/**
 * Reddit-style filled pill input with the label inside: the label sits
 * centred while empty, then shrinks to the top of the field once the
 * user focuses or types. Pure CSS (peer + placeholder-shown), the
 * only transition is label position/size — no JS animation.
 */
export function AuthField({
  id, label, type = "text", value, onChange, hint, ...props
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <div>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          placeholder=" "
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "peer h-14 w-full rounded-full border border-transparent bg-muted px-5 pt-4 pb-1 text-base outline-none",
            "hover:border-border focus:border-ring focus:bg-background",
          )}
          {...props}
        />
        <label
          htmlFor={id}
          className={cn(
            "pointer-events-none absolute left-5 text-muted-foreground transition-all duration-150",
            "top-1/2 -translate-y-1/2 text-base",
            "peer-focus:top-[18px] peer-focus:text-xs",
            "peer-[:not(:placeholder-shown)]:top-[18px] peer-[:not(:placeholder-shown)]:text-xs",
          )}
        >
          {label}
        </label>
      </div>
      {hint && <p className="px-5 pt-1.5 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Login prompt button used on account/wishlist/sell/admin empty states. */
export function LoginButton({ redirect }: { redirect?: string }) {
  const { openAuth } = useAuthSheet();
  return (
    <Button className="min-h-11" onClick={() => openAuth("login", redirect)}>
      Log In
    </Button>
  );
}
