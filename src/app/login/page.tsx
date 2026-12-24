"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AuthField } from "@/components/auth-sheet";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/client";
export default function Login() {
  const router = useRouter(); const qc = useQueryClient();
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const login = useMutation({
    mutationFn: () => api("/api/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
    onSuccess: (d: any) => { qc.invalidateQueries(); toast.success(`Welcome, ${d.user.name}`);
      router.push(d.user.role === "admin" ? "/admin" : "/account"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="mx-auto w-full max-w-[400px] px-2 py-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Log In</h1>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); login.mutate(); }}>
        <AuthField id="login-email" label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} required />
        <AuthField id="login-password" label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} required />
        <Button className="h-12 w-full rounded-full text-base font-semibold" disabled={login.isPending}>
          {login.isPending ? <><Loader2 className="animate-spin" /> Logging in…</> : "Log In"}
        </Button>
      </form>
      <p className="mt-6 text-sm">New to My Store? <Link href="/register" className="font-semibold text-primary hover:underline">Sign Up</Link></p>
    </div>
  );
}
