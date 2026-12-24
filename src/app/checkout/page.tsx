"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, MapPin, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, type FieldConfig } from "@/components/form-field";
import { EmptyState } from "@/components/empty-state";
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
  const [coupon, setCoupon] = useState<{ code: string; discountPaise: number } | null>(null);
  const [couponError, setCouponError] = useState("");
  const [formError, setFormError] = useState("");
  const applyCoupon = useMutation({
    mutationFn: () => api("/api/coupon", { method: "POST", body: JSON.stringify({ code: form.couponCode.trim(), subtotalPaise: cart?.subtotalPaise ?? 0 }) }),
    onSuccess: (d: any) => { setCoupon(d); setCouponError(""); toast.success(`Coupon applied: ${d.code}`); },
    onError: (e: Error) => { setCoupon(null); setCouponError(e.message); },
  });
  const [form, setForm] = useState({ name: "", phone: "", line1: "", line2: "", city: "", state: "", pincode: "", email: "", couponCode: "" });
  const setField = (k: string) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const content = useQuery({ queryKey: ["content"], queryFn: () => api("/api/content") });
  const addressFields: FieldConfig[] = [
    ...(!user ? [{ name: "email", label: "Email (for order updates)", type: "email", autoComplete: "email", required: true, span2: true }] : []),
    { name: "name", label: "Full name", autoComplete: "name", required: true },
    { name: "phone", label: "Mobile number", type: "tel", autoComplete: "tel", inputMode: "numeric", maxLength: 10, required: true },
    { name: "line1", label: "Address line 1", autoComplete: "address-line1", required: true, span2: true },
    { name: "line2", label: "Address line 2 (optional)", autoComplete: "address-line2", span2: true },
    { name: "city", label: "City", autoComplete: "address-level2", required: true },
    { name: "state", label: "State", autoComplete: "address-level1", required: true },
    { name: "pincode", label: "Pincode", autoComplete: "postal-code", inputMode: "numeric", maxLength: 6, required: true },
  ];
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
    return <EmptyState className="p-12 space-y-4">
      <p>Your cart is empty.</p>
      <Button asChild><Link href="/products">Browse products</Link></Button></EmptyState>;
  const freeAbove = content.data?.settings?.freeShipAbovePaise ?? 49900;
  const shipFee = content.data?.settings?.shippingPaise ?? 4900;
  const discount = coupon?.discountPaise ?? 0;
  const shipping = (cart?.subtotalPaise ?? 0) - discount >= freeAbove ? 0 : shipFee;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px] min-w-0">
      <div className="space-y-5 min-w-0">
        <h1 className="text-2xl font-bold">Checkout</h1>
        {!!saved.length && !useNew && (
          <Card><CardHeader><CardTitle className="flex items-center gap-2"><MapPin className="size-4" /> Delivery address</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {saved.map((a: any) => (
                <button key={a.id} type="button" aria-pressed={selectedId === a.id} onClick={() => setAddressId(a.id)}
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
              {addressFields.map((f) => <FormField key={f.name} field={f} idPrefix="checkout" value={(form as any)[f.name]} onChange={setField(f.name)} />)}
              {!!saved.length && <div className="flex items-end"><Button variant="ghost" onClick={() => setUseNew(false)}>Use saved address</Button></div>}
              {user && <p className="sm:col-span-2 text-xs text-muted-foreground">This address will be saved to your account for faster checkout next time.</p>}
            </CardContent></Card>
        )}
        <Card><CardHeader><CardTitle>Payment</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <label className="flex items-center gap-2 rounded-lg border border-primary bg-accent p-3">
              <input type="radio" name="pay" defaultChecked className="size-5 accent-teal-700" /> <span><strong>Cash on Delivery</strong> — pay when your order arrives</span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border p-3 opacity-60">
              <input type="radio" name="pay" disabled className="size-5 accent-teal-700" /> <span>Online payment (Razorpay) — <em>awaiting credentials</em></span>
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
          <div className="flex items-end gap-2">
            <div className="flex-1"><FormField field={{ name: "couponCode", label: "Coupon code", placeholder: "Enter code" }} idPrefix="checkout" value={form.couponCode} onChange={(v) => { setField("couponCode")(v); setCoupon(null); setCouponError(""); }} /></div>
            <Button variant="outline" disabled={!form.couponCode.trim() || applyCoupon.isPending} onClick={() => applyCoupon.mutate()}>
              {applyCoupon.isPending ? <Loader2 className="animate-spin" /> : "Apply"}</Button>
          </div>
          {coupon && <p className="text-sm font-medium text-teal-700">Coupon {coupon.code} applied — you save {money(coupon.discountPaise)}</p>}
          {couponError && <p className="text-sm font-medium text-destructive" role="alert">{couponError}</p>}
          {!!discount && <div className="flex justify-between text-teal-700"><span>Discount</span><span>−{money(discount)}</span></div>}
          <Separator />
          <div className="flex justify-between text-base font-bold"><span>Total</span><span>{money((cart?.subtotalPaise ?? 0) - discount + shipping)}</span></div>
          {formError && <p className="text-sm font-medium text-destructive" role="alert">{formError}</p>}
          <Button size="lg" className="w-full mt-2" disabled={place.isPending} onClick={() => {
            if (showForm) {
              if (!user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return setFormError("Enter a valid email address.");
              if (form.name.trim().length < 2) return setFormError("Enter your full name.");
              if (!/^[6-9]\d{9}$/.test(form.phone)) return setFormError("Enter a valid 10-digit mobile number.");
              if (form.line1.trim().length < 5) return setFormError("Enter your address.");
              if (!form.city.trim() || !form.state.trim()) return setFormError("Enter city and state.");
              if (!/^\d{6}$/.test(form.pincode)) return setFormError("Enter a valid 6-digit pincode.");
            }
            setFormError(""); place.mutate();
          }}>
            {place.isPending ? <><Loader2 className="animate-spin" /> Placing order…</> : "Place order (COD)"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
