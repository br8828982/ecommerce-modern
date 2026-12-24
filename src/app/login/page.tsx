"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
    <Card className="mx-auto max-w-sm">
      <CardHeader><CardTitle>Login</CardTitle><CardDescription>Welcome back to My Store.</CardDescription></CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); login.mutate(); }}>
          <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div><Label>Password</Label><Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <Button className="w-full" size="lg" disabled={login.isPending}>{login.isPending ? <><Loader2 className="animate-spin" /> Logging in…</> : "Login"}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">New here? <Link href="/register" className="text-primary hover:underline">Create account</Link></p>
        <p className="mt-2 text-center text-xs text-muted-foreground">Google / OTP login — awaiting credentials.</p>
      </CardContent>
    </Card>
  );
}
