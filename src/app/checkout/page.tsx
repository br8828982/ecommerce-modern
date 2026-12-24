"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { useCart, useMe } from "@/components/header";
import { api } from "@/lib/client";
import { money, cn } from "@/lib/utils";

export default function Checkout() {
  const router = useRouter();
  const qc = useQueryClient();
  const { data: cart } = useCart();
  const { data: me } = useMe();
  const user = me?.user;
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: () => api("/api/addresses"), enabled: !!user });
  const [addressId, setAddressId] = useState<string>("");
  const [useNew, setUseNew] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", email: "", couponCode: "" });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });
  const saved = addresses.data?.addresses ?? [];
  const selectedId = addressId || saved.find((a: any) => a.isDefault)?.id || saved[0]?.id || "";
  const showForm = !user || useNew || !saved.length;

  const place = useMutation({
    mutationFn: () => api("/api/checkout", { method: "POST", body: JSON.stringify({
      paymentMethod: "cod",
      email: user ? undefined : form.email,
      couponCode: form.couponCode || undefined,
      ...(showForm
        ? { address: { name: form.name, phone: form.phone, line1: form.line1, line2: form.line2 || undefined, city: form.city, state: form.state, pincode: form.pincode } }
        : { addressId: selectedId }),
    }) }),
    onSuccess: (d: any) => {
      qc.invalidateQueries({ queryKey: ["cart"] });
      qc.invalidateQueries({ queryKey: ["addresses"] });
      toast.success(`Order placed: ${d.order.orderNumber}`);
      router.push(user ? `/orders/${d.order.id}` : "/");
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (cart && !cart.items.length)
    return <div className="rounded-xl border border-dashed p-12 text-center space-y-4">
      <p className="text-muted-foreground">Your cart is empty.</p>
      <Button asChild><Link href="/products">Browse products</Link></Button></div>;
  const shipping = (cart?.subtotalPaise ?? 0) >= 49900 ? 0 : 4900;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px] min-w-0">
      <div className="space-y-5 min-w-0">
        <h1 className="text-2xl font-bold">Checkout</h1>
        {!!saved.length && !useNew && (
          <Card><CardHeader><CardTitle className="flex items-center gap-2"><MapPin className="size-4" /> Delivery address</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {saved.map((a: any) => (
                <button key={a.id} type="button" onClick={() => setAddressId(a.id)}
                  className={cn("w-full rounded-lg border p-3 text-left text-sm transition-colors", selectedId === a.id ? "border-primary bg-accent" : "hover:bg-muted/50")}>
                  <span className="font-medium">{a.name}</span> {a.isDefault && <Badge variant="secondary">Default</Badge>}
                  <span className="block text-muted-foreground">{a.line1}{a.line2 ? ", " + a.line2 : ""}, {a.city}, {a.state} — {a.pincode} · {a.phone}</span>
                </button>
              ))}
              <Button variant="outline" onClick={() => setUseNew(true)}><Plus /> Use a new address</Button>
            </CardContent></Card>
        )}
        {showForm && (
          <Card><CardHeader><CardTitle>Delivery address</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {!user && <div className="sm:col-span-2"><Label>Email (for order updates)</Label><Input type="email" value={form.email} onChange={set("email")} required /></div>}
              <div><Label>Full name</Label><Input value={form.name} onChange={set("name")} required /></div>
              <div><Label>Mobile number</Label><Input inputMode="numeric" maxLength={10} value={form.phone} onChange={set("phone")} required /></div>
              <div className="sm:col-span-2"><Label>Address line 1</Label><Input value={form.line1} onChange={set("line1")} required /></div>
              <div className="sm:col-span-2"><Label>Address line 2 (optional)</Label><Input value={form.line2} onChange={set("line2")} /></div>
              <div><Label>City</Label><Input value={form.city} onChange={set("city")} required /></div>
              <div><Label>State</Label><Input value={form.state} onChange={set("state")} required /></div>
              <div><Label>Pincode</Label><Input inputMode="numeric" maxLength={6} value={form.pincode} onChange={set("pincode")} required /></div>
              {!!saved.length && <div className="flex items-end"><Button variant="ghost" onClick={() => setUseNew(false)}>Use saved address</Button></div>}
              {user && <p className="sm:col-span-2 text-xs text-muted-foreground">This address will be saved to your account for faster checkout next time.</p>}
            </CardContent></Card>
        )}
        <Card><CardHeader><CardTitle>Payment</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <label className="flex items-center gap-2 rounded-lg border border-primary bg-accent p-3">
              <input type="radio" name="pay" defaultChecked /> <span><strong>Cash on Delivery</strong> — pay when your order arrives</span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border p-3 opacity-60">
              <input type="radio" name="pay" disabled /> <span>Online payment (Razorpay) — <em>awaiting credentials</em></span>
            </label>
          </CardContent></Card>
      </div>
      <Card className="h-fit">
        <CardHeader><CardTitle>Order summary</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {cart?.items?.map((i: any) => (
            <div key={i.id} className="flex justify-between gap-2"><span className="min-w-0 truncate">{i.name} × {i.qty}</span><span>{money(i.lineTotalPaise)}</span></div>
          ))}
          <Separator />
          <div className="flex justify-between"><span>Subtotal</span><span>{money(cart?.subtotalPaise ?? 0)}</span></div>
          <div className="flex justify-between"><span>Shipping</span><span>{shipping ? money(shipping) : "Free"}</span></div>
          <div><Label>Coupon code</Label><Input value={form.couponCode} onChange={set("couponCode")} placeholder="e.g. DEMO10" /></div>
          <Separator />
          <div className="flex justify-between text-base font-bold"><span>Total</span><span>{money((cart?.subtotalPaise ?? 0) + shipping)}</span></div>
          <Button size="lg" className="w-full mt-2" disabled={place.isPending} onClick={() => place.mutate()}>
            {place.isPending ? <><Loader2 className="animate-spin" /> Placing order…</> : "Place order (COD)"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
