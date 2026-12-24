"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BottomSheet } from "@/components/bottom-sheet";
import { startNavProgress } from "@/components/nav-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/client";
import { cn } from "@/lib/utils";

type AuthMode = "login" | "register";
const AuthSheetContext = React.createContext<{ openAuth: (mode?: AuthMode, redirect?: string) => void }>({
  openAuth: () => {},
});
export const useAuthSheet = () => React.useContext(AuthSheetContext);

/**
 * Login / Sign up as a bottom-sheet popup (modern app pattern) instead
 * of sending the user to a separate page. Opened from the bottom-nav
 * Account tab, desktop header, and login prompts across the app.
 * Success closes the sheet, refreshes auth state everywhere (header,
 * bottom nav, wishlist/cart) and stays on the current page — unless a
 * redirect was requested (e.g. back to checkout). The /login and
 * /register routes still exist as direct-link fallbacks.
 */
export function AuthSheetProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<AuthMode>("login");
  const redirectRef = React.useRef<string | undefined>(undefined);
  const router = useRouter();
  const qc = useQueryClient();

  const openAuth = React.useCallback((m: AuthMode = "login", redirect?: string) => {
    setMode(m);
    redirectRef.current = redirect;
    setOpen(true);
  }, []);
  const value = React.useMemo(() => ({ openAuth }), [openAuth]);

  const [loginForm, setLoginForm] = React.useState({ email: "", password: "" });
  const [registerForm, setRegisterForm] = React.useState({ name: "", email: "", password: "" });
  const [error, setError] = React.useState("");

  const onSuccess = (message: string) => {
    qc.invalidateQueries();
    toast.success(message);
    setOpen(false);
    setError("");
    setLoginForm({ email: "", password: "" });
    setRegisterForm({ name: "", email: "", password: "" });
    const redirect = redirectRef.current;
    redirectRef.current = undefined;
    if (redirect) {
      startNavProgress();
      router.push(redirect);
    }
  };

  const login = useMutation({
    mutationFn: () => api("/api/auth/login", { method: "POST", body: JSON.stringify(loginForm) }),
    onSuccess: (d: any) => onSuccess(`Welcome, ${d.user.name}`),
    onError: (e: Error) => setError(e.message),
  });
  const register = useMutation({
    mutationFn: () => api("/api/auth/register", { method: "POST", body: JSON.stringify(registerForm) }),
    onSuccess: () => onSuccess("Account created"),
    onError: (e: Error) => setError(e.message),
  });
  const pending = login.isPending || register.isPending;

  const switchMode = (m: AuthMode) => {
    setMode(m);
    setError("");
  };

  return (
    <AuthSheetContext.Provider value={value}>
      {children}
      <BottomSheet
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setError("");
        }}
        title={mode === "login" ? "Login" : "Create account"}
        description={mode === "login" ? "Welcome back to My Store." : "Shop faster with saved addresses and order tracking."}
      >
        <div className="space-y-4 px-4 py-4">
          {/* Segmented Login / Sign up toggle */}
          <div className="grid grid-cols-2 rounded-full bg-muted p-1" role="tablist" aria-label="Login or sign up">
            {(["login", "register"] as AuthMode[]).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={cn(
                  "min-h-11 rounded-full text-sm font-semibold transition-all motion-safe:active:scale-[0.97]",
                  mode === m ? "bg-background shadow-sm" : "text-muted-foreground active:bg-background/60",
                )}
              >
                {m === "login" ? "Login" : "Sign up"}
              </button>
            ))}
          </div>

          {error && (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2.5 text-sm font-medium text-destructive">
              {error}
            </p>
          )}

          {mode === "login" ? (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setError("");
                login.mutate();
              }}
            >
              <div>
                <Label htmlFor="auth-login-email">Email</Label>
                <Input id="auth-login-email" type="email" autoComplete="email" className="h-11" required
                  value={loginForm.email} onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="auth-login-password">Password</Label>
                <Input id="auth-login-password" type="password" autoComplete="current-password" className="h-11" required
                  value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
              </div>
              <Button className="min-h-11 w-full" size="lg" disabled={pending}>
                {login.isPending ? <><Loader2 className="animate-spin" /> Logging in…</> : "Login"}
              </Button>
              <p className="text-center text-xs text-muted-foreground">Google / OTP login — awaiting credentials.</p>
            </form>
          ) : (
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                setError("");
                register.mutate();
              }}
            >
              <div>
                <Label htmlFor="auth-register-name">Full name</Label>
                <Input id="auth-register-name" autoComplete="name" className="h-11" required
                  value={registerForm.name} onChange={(e) => setRegisterForm({ ...registerForm, name: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="auth-register-email">Email</Label>
                <Input id="auth-register-email" type="email" autoComplete="email" className="h-11" required
                  value={registerForm.email} onChange={(e) => setRegisterForm({ ...registerForm, email: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="auth-register-password">Password (min 8 characters)</Label>
                <Input id="auth-register-password" type="password" autoComplete="new-password" className="h-11" required
                  value={registerForm.password} onChange={(e) => setRegisterForm({ ...registerForm, password: e.target.value })} />
              </div>
              <Button className="min-h-11 w-full" size="lg" disabled={pending}>
                {register.isPending ? <><Loader2 className="animate-spin" /> Creating…</> : "Create account"}
              </Button>
            </form>
          )}
        </div>
      </BottomSheet>
    </AuthSheetContext.Provider>
  );
}

/** Login prompt button used on account/wishlist/sell/admin empty states. */
export function LoginButton({ redirect }: { redirect?: string }) {
  const { openAuth } = useAuthSheet();
  return (
    <Button className="min-h-11" onClick={() => openAuth("login", redirect)}>
      Login
    </Button>
  );
}
