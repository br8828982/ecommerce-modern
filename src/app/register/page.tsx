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
export default function Register() {
  const router = useRouter(); const qc = useQueryClient();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const register = useMutation({
    mutationFn: () => api("/api/auth/register", { method: "POST", body: JSON.stringify(form) }),
    onSuccess: () => { qc.invalidateQueries(); toast.success("Account created"); router.push("/account"); },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader><CardTitle>Create account</CardTitle><CardDescription>Shop faster with saved addresses and order tracking.</CardDescription></CardHeader>
      <CardContent>
        <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); register.mutate(); }}>
          <div><Label>Full name</Label><Input value={form.name} onChange={set("name")} required /></div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={set("email")} required /></div>
          <div><Label>Password (min 8 characters)</Label><Input type="password" value={form.password} onChange={set("password")} required /></div>
          <Button className="w-full" size="lg" disabled={register.isPending}>{register.isPending ? <><Loader2 className="animate-spin" /> Creating…</> : "Create account"}</Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">Already have an account? <Link href="/login" className="text-primary hover:underline">Login</Link></p>
      </CardContent>
    </Card>
  );
}
