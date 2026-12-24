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
export default function Register() {
  const router = useRouter(); const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const register = useMutation({
    mutationFn: () => api("/api/auth/register", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries(); toast.success("Account created"); router.push("/account"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <div className="mx-auto w-full max-w-[400px] px-2 py-6">
      <h1 className="mb-6 text-2xl font-bold tracking-tight">Sign Up</h1>
      <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); register.mutate(); }}>
        <AuthField id="register-name" label="Full name" autoComplete="name" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
        <AuthField id="register-email" label="Email" type="email" autoComplete="email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
        <AuthField id="register-password" label="Password" type="password" autoComplete="new-password" hint="Minimum 8 characters." value={form.password} onChange={(v) => setForm({ ...form, password: v })} required minLength={8} />
        <Button className="h-12 w-full rounded-full text-base font-semibold" disabled={register.isPending}>
          {register.isPending ? <><Loader2 className="animate-spin" /> Creating…</> : "Sign Up"}
        </Button>
      </form>
      <p className="mt-6 text-sm">Already have an account? <Link href="/login" className="font-semibold text-primary hover:underline">Log In</Link></p>
    </div>
  );
}
