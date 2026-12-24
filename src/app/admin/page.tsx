"use client";
import { EmptyState } from "@/components/empty-state";
import { formatDate, formatDateTime } from "@/lib/format";
import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginButton } from "@/components/auth-sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { CountBadge } from "@/components/count-badge";
import { Badge } from "@/components/ui/badge";

import { useMe } from "@/components/header";
import { api } from "@/lib/client";
import { money } from "@/lib/utils";

export default function Admin() {
  const qc = useQueryClient();
  const { data: me, isLoading } = useMe();
  const isAdmin = me?.user?.role === "admin";
  const dash = useQuery({ queryKey: ["admin", "dashboard"], queryFn: () => api("/api/admin?view=dashboard"), enabled: isAdmin });
  const products = useQuery({ queryKey: ["admin", "products"], queryFn: () => api("/api/admin?view=products"), enabled: isAdmin });
  const sellers = useQuery({ queryKey: ["admin", "sellers"], queryFn: () => api("/api/admin?view=sellers"), enabled: isAdmin });
  const orders = useQuery({ queryKey: ["admin", "orders"], queryFn: () => api("/api/admin?view=orders"), enabled: isAdmin });
  const customers = useQuery({ queryKey: ["admin", "customers"], queryFn: () => api("/api/admin?view=customers"), enabled: isAdmin });
  const coupons = useQuery({ queryKey: ["admin", "coupons"], queryFn: () => api("/api/admin?view=coupons"), enabled: isAdmin });
  const warehouses = useQuery({ queryKey: ["admin", "warehouses"], queryFn: () => api("/api/admin?view=warehouses"), enabled: isAdmin });
  const catalogue = useQuery({ queryKey: ["admin", "catalogue"], queryFn: () => api("/api/admin?view=catalogue"), enabled: isAdmin });
  const returns = useQuery({ queryKey: ["admin", "returns"], queryFn: () => api("/api/admin?view=returns"), enabled: isAdmin });
  const reviewsQ = useQuery({ queryKey: ["admin", "reviews"], queryFn: () => api("/api/admin?view=reviews"), enabled: isAdmin });
  const support = useQuery({ queryKey: ["admin", "support"], queryFn: () => api("/api/admin?view=support"), enabled: isAdmin });
  const content = useQuery({ queryKey: ["admin", "content"], queryFn: () => api("/api/admin?view=content"), enabled: isAdmin });
  const finance = useQuery({ queryKey: ["admin", "finance"], queryFn: () => api("/api/admin?view=finance"), enabled: isAdmin });
  const auditQ = useQuery({ queryKey: ["admin", "audit"], queryFn: () => api("/api/admin?view=audit"), enabled: isAdmin });
  const settingsQ = useQuery({ queryKey: ["admin", "settings"], queryFn: () => api("/api/admin?view=settings"), enabled: isAdmin });
  const countsQ = useQuery({ queryKey: ["admin", "counts"], queryFn: () => api("/api/admin?view=counts"), enabled: isAdmin,
    refetchInterval: 30_000, refetchOnWindowFocus: true });
  const counts = countsQ.data?.counts ?? {};
  const [tab, setTab] = useState("dashboard");
  const [forms, setForms] = useState({ category: "", brand: "", couponCode: "", couponPercent: "", warehouseCode: "", warehouseName: "", bannerTitle: "", bannerSub: "", bannerImage: "", bannerCategory: "", faqQ: "", faqA: "", settleSeller: "", setKey: "commissionBps", setValue: "" });
  const [ticketReply, setTicketReply] = useState<Record<string, string>>({});
  const act = useMutation({
    mutationFn: (v: any) => api("/api/admin", { method: "POST", body: JSON.stringify(v) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin"] }); qc.invalidateQueries({ queryKey: ["categories"] }); toast.success("Done"); },
    onError: (e: Error) => toast.error(e.message),
  });
  if (isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (!isAdmin) return <div className="rounded-xl border border-dashed p-12 text-center space-y-4">
    <p className="text-muted-foreground">Super-admin login required.</p><LoginButton /></div>;
  const s = dash.data?.stats;
  return (
    <div className="space-y-5 min-w-0">
      <h1 className="text-2xl font-bold">Super admin</h1>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="max-w-full">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="products">Products<CountBadge count={counts.products ?? 0} className="ml-1.5" /></TabsTrigger>
          <TabsTrigger value="sellers">Sellers<CountBadge count={counts.sellers ?? 0} className="ml-1.5" /></TabsTrigger>
          <TabsTrigger value="orders">Orders<CountBadge count={counts.orders ?? 0} className="ml-1.5" /></TabsTrigger>
          <TabsTrigger value="customers">Customers<CountBadge count={counts.customers ?? 0} className="ml-1.5" /></TabsTrigger><TabsTrigger value="catalogue">Catalogue</TabsTrigger>
          <TabsTrigger value="coupons">Coupons</TabsTrigger><TabsTrigger value="warehouses">Warehouses</TabsTrigger>
          <TabsTrigger value="returns">Returns<CountBadge count={counts.returns ?? 0} className="ml-1.5" /></TabsTrigger>
          <TabsTrigger value="reviews">Reviews<CountBadge count={counts.reviews ?? 0} className="ml-1.5" /></TabsTrigger>
          <TabsTrigger value="support">Support<CountBadge count={counts.support ?? 0} className="ml-1.5" /></TabsTrigger>
          <TabsTrigger value="content">Banners &amp; FAQs</TabsTrigger><TabsTrigger value="finance">Finance</TabsTrigger>
          <TabsTrigger value="audit">Audit log</TabsTrigger><TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="dashboard" className="space-y-5 pt-3 min-w-0">
          {dash.isLoading && <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">{Array.from({length:5}).map((_,i)=><Skeleton key={i} className="h-24 rounded-xl" />)}</div>}
          {dash.isError && <EmptyState className="space-y-3"><p>Could not load dashboard data.</p>
            <Button variant="outline" onClick={() => dash.refetch()}>Retry</Button></EmptyState>}
          {(() => {
            const attention = [
              ["orders", "New orders to fulfil", counts.orders],
              ["products", "Products pending approval", counts.products],
              ["sellers", "Sellers pending approval", counts.sellers],
              ["reviews", "Reviews pending approval", counts.reviews],
              ["returns", "Return requests", counts.returns],
              ["support", "Open support tickets", counts.support],
              ["customers", "New customers (24h)", counts.customers],
            ].filter(([, , n]) => (n as number) > 0);
            return attention.length ? (
              <div className="space-y-2">
                <h2 className="font-bold">Needs attention</h2>
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
                  {attention.map(([value, label, n]) => (
                    <button key={value as string} type="button" onClick={() => setTab(value as string)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 text-left hover:bg-destructive/10">
                      <span className="text-sm font-medium">{label}</span>
                      <Badge variant="destructive" className="h-6 min-w-6 rounded-full px-2 text-xs font-bold">{n as number}</Badge>
                    </button>
                  ))}
                </div>
              </div>
            ) : <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">Nothing pending — all caught up.</p>;
          })()}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            {[["Orders", s?.orders], ["Revenue", s ? money(s.revenuePaise) : "—"], ["Products", s?.products], ["Sellers", s?.sellers], ["Customers", s?.customers]].map(([label, value]) => (
              <Card key={label as string} className="py-4"><CardContent className="px-4">
                <p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-extrabold">{value ?? "—"}</p>
              </CardContent></Card>
            ))}
          </div>
          <h2 className="font-bold">Recent orders</h2>
          <Table><TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Customer</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead>Payment</TableHead></TableRow></TableHeader>
            <TableBody>{dash.data?.recentOrders?.map((o: any) => (
              <TableRow key={o.id}><TableCell><Link className="text-primary hover:underline font-medium" href={`/orders/${o.id}`}>{o.orderNumber}</Link></TableCell>
                <TableCell>{o.customerName}</TableCell><TableCell>{money(o.totalPaise)}</TableCell>
                <TableCell><StatusBadge status={o.status} /></TableCell><TableCell>{o.paymentMethod.toUpperCase()} {o.paymentStatus}</TableCell></TableRow>))}
            </TableBody></Table>
        </TabsContent>
        <TabsContent value="products" className="pt-3 min-w-0">
          <Table><TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Seller</TableHead><TableHead>Price</TableHead><TableHead>Stock</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>{products.data?.products?.map((p: any) => (
              <TableRow key={p.id}><TableCell className="whitespace-normal min-w-44"><span className="font-medium">{p.name}</span></TableCell>
                <TableCell>{p.seller?.businessName}</TableCell><TableCell>{money(p.pricePaise)}</TableCell><TableCell>{p.stock}</TableCell>
                <TableCell><StatusBadge status={p.status} /></TableCell>
                <TableCell><div className="flex gap-2">
                  {p.status !== "active" && <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ action: "product-status", id: p.id, status: "active" })}>Approve</Button>}
                  {p.status !== "rejected" && <Button size="sm" variant="destructive" disabled={act.isPending} onClick={() => act.mutate({ action: "product-status", id: p.id, status: "rejected" })}>Reject</Button>}
                </div></TableCell></TableRow>))}
            </TableBody></Table>
        </TabsContent>
        <TabsContent value="sellers" className="pt-3 min-w-0">
          <Table><TableHeader><TableRow><TableHead>Store</TableHead><TableHead>Owner</TableHead><TableHead>KYC</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>{sellers.data?.sellers?.map((x: any) => (
              <TableRow key={x.id}><TableCell className="font-medium">{x.businessName}</TableCell>
                <TableCell>{x.user.name} · {x.user.email}</TableCell><TableCell><StatusBadge status={x.kycStatus} /></TableCell>
                <TableCell><StatusBadge status={x.status} /></TableCell>
                <TableCell><div className="flex gap-2">
                  {x.status !== "approved" && <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ action: "seller-status", id: x.id, status: "approved" })}>Approve</Button>}
                  {x.status !== "rejected" && <Button size="sm" variant="destructive" disabled={act.isPending} onClick={() => act.mutate({ action: "seller-status", id: x.id, status: "rejected" })}>Reject</Button>}
                </div></TableCell></TableRow>))}
            </TableBody></Table>
        </TabsContent>
        <TabsContent value="orders" className="pt-3 min-w-0">
          <Table><TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Customer</TableHead><TableHead>Items</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead>Payment</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>{orders.data?.orders?.map((o: any) => (
              <TableRow key={o.id}><TableCell><Link className="text-primary hover:underline font-medium" href={`/orders/${o.id}`}>{o.orderNumber}</Link>
                <span className="block text-xs text-muted-foreground">{formatDate(o.createdAt)}</span></TableCell>
                <TableCell>{o.customerName}</TableCell>
                <TableCell className="whitespace-normal min-w-40">{o.items.map((i: any) => `${i.productName} ×${i.qty}`).join(", ")}</TableCell>
                <TableCell>{money(o.totalPaise)}</TableCell><TableCell><StatusBadge status={o.status} /></TableCell>
                <TableCell>{o.paymentMethod.toUpperCase()} <StatusBadge status={o.paymentStatus} /></TableCell>
                <TableCell>{o.paymentMethod === "cod" && o.paymentStatus !== "paid" &&
                  <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ action: "collect-cod", id: o.id })}>Mark COD collected</Button>}</TableCell></TableRow>))}
            </TableBody></Table>
        </TabsContent>
        <TabsContent value="customers" className="pt-3 min-w-0">
          <Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Role</TableHead><TableHead>Orders</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>{customers.data?.customers?.map((c: any) => (
              <TableRow key={c.id}><TableCell className="font-medium">{c.name}</TableCell><TableCell>{c.email}</TableCell>
                <TableCell>{c.role}</TableCell><TableCell>{c.orders}</TableCell><TableCell><StatusBadge status={c.status} /></TableCell></TableRow>))}
            </TableBody></Table>
        </TabsContent>
        <TabsContent value="catalogue" className="space-y-5 pt-3 min-w-0">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle>Add category</CardTitle></CardHeader><CardContent>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); act.mutate({ action: "category", name: forms.category }); }}>
                <Input value={forms.category} onChange={(e) => setForms({ ...forms, category: e.target.value })} placeholder="Category name" required />
                <Button>Add</Button></form>
              <p className="mt-3 text-sm text-muted-foreground">{catalogue.data?.categories?.map((c: any) => c.name).join(" · ")}</p>
            </CardContent></Card>
            <Card><CardHeader><CardTitle>Add brand</CardTitle></CardHeader><CardContent>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); act.mutate({ action: "brand", name: forms.brand }); }}>
                <Input value={forms.brand} onChange={(e) => setForms({ ...forms, brand: e.target.value })} placeholder="Brand name" required />
                <Button>Add</Button></form>
              <p className="mt-3 text-sm text-muted-foreground">{catalogue.data?.brands?.map((b: any) => b.name).join(" · ")}</p>
            </CardContent></Card>
          </div>
        </TabsContent>
        <TabsContent value="coupons" className="space-y-5 pt-3 min-w-0">
          <Card><CardHeader><CardTitle>Create coupon</CardTitle></CardHeader><CardContent>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault();
              act.mutate({ action: "coupon", code: forms.couponCode, percentOff: parseInt(forms.couponPercent, 10) }); }}>
              <Input className="w-40" value={forms.couponCode} onChange={(e) => setForms({ ...forms, couponCode: e.target.value })} placeholder="CODE" required />
              <Input className="w-32" type="number" min="1" max="90" value={forms.couponPercent} onChange={(e) => setForms({ ...forms, couponPercent: e.target.value })} placeholder="% off" required />
              <Button>Create</Button></form>
          </CardContent></Card>
          <Table><TableHeader><TableRow><TableHead>Code</TableHead><TableHead>% off</TableHead><TableHead>Used</TableHead><TableHead>Active</TableHead></TableRow></TableHeader>
            <TableBody>{coupons.data?.coupons?.map((c: any) => (
              <TableRow key={c.id}><TableCell className="font-medium">{c.code}</TableCell><TableCell>{c.percentOff}%</TableCell>
                <TableCell>{c.usedCount}</TableCell><TableCell>{c.isActive ? "Yes" : "No"}</TableCell></TableRow>))}
            </TableBody></Table>
        </TabsContent>
        <TabsContent value="warehouses" className="space-y-5 pt-3 min-w-0">
          <Card><CardHeader><CardTitle>Add warehouse</CardTitle></CardHeader><CardContent>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault();
              act.mutate({ action: "warehouse", code: forms.warehouseCode, name: forms.warehouseName }); }}>
              <Input className="w-36" value={forms.warehouseCode} onChange={(e) => setForms({ ...forms, warehouseCode: e.target.value })} placeholder="Code" required />
              <Input className="w-56" value={forms.warehouseName} onChange={(e) => setForms({ ...forms, warehouseName: e.target.value })} placeholder="Name" required />
              <Button>Add</Button></form>
          </CardContent></Card>
          <Table><TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead>City</TableHead><TableHead>Active</TableHead></TableRow></TableHeader>
            <TableBody>{warehouses.data?.warehouses?.map((w: any) => (
              <TableRow key={w.id}><TableCell>{w.code}</TableCell><TableCell>{w.name}</TableCell>
                <TableCell>{w.city ?? "—"}</TableCell><TableCell>{w.isActive ? "Yes" : "No"}</TableCell></TableRow>))}
            </TableBody></Table>
        </TabsContent>

        <TabsContent value="returns" className="pt-3 min-w-0">
          {returns.data?.returns?.length ? (
          <Table><TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Item</TableHead><TableHead>Customer</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>{returns.data.returns.map((r: any) => (
              <TableRow key={r.id}><TableCell>{r.order.orderNumber}</TableCell>
                <TableCell className="whitespace-normal min-w-40">{r.orderItem.productName} · {money(r.orderItem.lineTotalPaise)}</TableCell>
                <TableCell>{r.user.name}</TableCell><TableCell>{r.reason}</TableCell>
                <TableCell><StatusBadge status={r.status} /></TableCell>
                <TableCell><div className="flex flex-wrap gap-1">
                  {["approved", "picked_up", "completed", "rejected"].filter((s) => s !== r.status).map((s) => (
                    <Button key={s} size="sm" variant={s === "rejected" ? "destructive" : "outline"}
                      disabled={act.isPending} onClick={() => act.mutate({ action: "return-status", id: r.id, status: s })}>{s.replace(/_/g, " ")}</Button>))}
                </div></TableCell></TableRow>))}
            </TableBody></Table>) : <EmptyState>No return requests.</EmptyState>}
        </TabsContent>
        <TabsContent value="reviews" className="space-y-4 pt-3 min-w-0">
          <p className="text-sm text-muted-foreground">Reviews appear on the product page only after approval. Pending reviews are listed first.</p>
          {reviewsQ.data?.reviews?.length ? (
          <Table><TableHeader><TableRow><TableHead>Product</TableHead><TableHead>Customer</TableHead><TableHead>Rating</TableHead><TableHead>Review</TableHead><TableHead>Date</TableHead><TableHead>Status</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
            <TableBody>{reviewsQ.data.reviews.map((r: any) => (
              <TableRow key={r.id}>
                <TableCell className="whitespace-normal min-w-40"><Link className="text-primary hover:underline font-medium" href={`/product/${r.product.slug}`}>{r.product.name}</Link></TableCell>
                <TableCell className="whitespace-normal min-w-32">{r.user.name}<span className="block text-xs text-muted-foreground break-all">{r.user.email}</span></TableCell>
                <TableCell>{"★".repeat(r.rating)}<span className="text-muted-foreground">{"★".repeat(5 - r.rating)}</span></TableCell>
                <TableCell className="whitespace-normal min-w-52 max-w-80">
                  {r.title && <span className="block font-medium">{r.title}</span>}
                  {r.body && <span className="block text-muted-foreground whitespace-pre-wrap break-words">{r.body}</span>}
                  {!r.title && !r.body && <span className="text-muted-foreground">—</span>}</TableCell>
                <TableCell>{formatDate(r.createdAt)}</TableCell>
                <TableCell><StatusBadge status={r.status} /></TableCell>
                <TableCell><div className="flex flex-wrap gap-1">
                  {r.status !== "approved" && <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ action: "review-status", id: r.id, status: "approved" })}>Approve</Button>}
                  {r.status !== "rejected" && <Button size="sm" variant="destructive" disabled={act.isPending} onClick={() => act.mutate({ action: "review-status", id: r.id, status: "rejected" })}>Reject</Button>}
                  {r.status !== "pending" && <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ action: "review-status", id: r.id, status: "pending" })}>Pending</Button>}
                </div></TableCell></TableRow>))}
            </TableBody></Table>) : <EmptyState>No reviews yet.</EmptyState>}
        </TabsContent>
        <TabsContent value="support" className="space-y-4 pt-3 min-w-0">
          {support.data?.tickets?.length ? support.data.tickets.map((t: any) => (
            <Card key={t.id}><CardHeader><CardTitle className="flex flex-wrap items-center gap-2 text-base">
              {t.subject} <StatusBadge status={t.status} />
              <span className="text-sm font-normal text-muted-foreground">{t.user.name} · {t.user.email}</span></CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {t.messages.map((m: any) => (
                  <div key={m.id} className={`rounded-lg border p-3 ${m.isAdmin ? "bg-muted/60" : ""}`}>
                    <p className="text-xs text-muted-foreground">{m.isAdmin ? "Support team" : t.user.name} · {formatDateTime(m.createdAt)}</p>
                    <p className="whitespace-pre-wrap break-words">{m.body}</p></div>))}
                {t.status !== "closed" && (
                  <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault();
                    act.mutate({ action: "ticket-reply", id: t.id, message: ticketReply[t.id] }); }}>
                    <Input className="min-w-52 flex-1" required placeholder="Reply to customer…"
                      value={ticketReply[t.id] ?? ""} onChange={(e) => setTicketReply({ ...ticketReply, [t.id]: e.target.value })} />
                    <Button>Reply</Button>
                    <Button type="button" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ action: "ticket-close", id: t.id })}>Close</Button>
                  </form>)}
              </CardContent></Card>
          )) : <EmptyState>No support tickets.</EmptyState>}
        </TabsContent>
        <TabsContent value="content" className="space-y-5 pt-3 min-w-0">
          <div className="grid gap-4 md:grid-cols-2">
            <Card><CardHeader><CardTitle>Add banner</CardTitle></CardHeader><CardContent>
              <form className="space-y-2" onSubmit={(e) => { e.preventDefault();
                act.mutate({ action: "banner", title: forms.bannerTitle, subtitle: forms.bannerSub || undefined, imageUrl: forms.bannerImage || undefined, categoryId: forms.bannerCategory || null }); }}>
                <Input placeholder="Banner title" required value={forms.bannerTitle}
                  onChange={(e) => setForms({ ...forms, bannerTitle: e.target.value })} />
                <Input placeholder="Subtitle (optional)" value={forms.bannerSub}
                  onChange={(e) => setForms({ ...forms, bannerSub: e.target.value })} />
                <Input placeholder="Image URL (optional, e.g. /demo/demo-smart-watch.webp)" value={forms.bannerImage}
                  onChange={(e) => setForms({ ...forms, bannerImage: e.target.value })} />
                <div><Label>Show on</Label>
                  <select aria-label="Banner category" className="h-11 w-full rounded-md border bg-background px-3 text-sm"
                    value={forms.bannerCategory}
                    onChange={(e) => setForms({ ...forms, bannerCategory: e.target.value })}>
                    <option value="">All categories / For You</option>
                    {catalogue.data?.categories?.map((c: any) => (
                      <option key={c.id} value={c.id}>{c.name}</option>))}
                  </select></div>
                <Button>Add banner</Button></form>
              <ul className="mt-3 space-y-2 text-sm">{content.data?.banners?.map((b: any) => (
                <li key={b.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate">{b.title} <span className="text-muted-foreground">· {b.category?.name ?? "For You"}</span> {b.isActive ? "" : "(hidden)"}</span>
                  <span className="flex shrink-0 gap-1">
                    <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ action: "banner-toggle", id: b.id })}>
                      {b.isActive ? "Hide" : "Show"}</Button>
                    <Button size="sm" variant="outline" className="text-destructive" disabled={act.isPending} onClick={() => act.mutate({ action: "banner-delete", id: b.id })}>Delete</Button>
                  </span></li>))}
              </ul></CardContent></Card>
            <Card><CardHeader><CardTitle>Add FAQ</CardTitle></CardHeader><CardContent>
              <form className="space-y-2" onSubmit={(e) => { e.preventDefault();
                act.mutate({ action: "faq", question: forms.faqQ, answer: forms.faqA }); }}>
                <Input placeholder="Question" required value={forms.faqQ}
                  onChange={(e) => setForms({ ...forms, faqQ: e.target.value })} />
                <Input placeholder="Answer" required value={forms.faqA}
                  onChange={(e) => setForms({ ...forms, faqA: e.target.value })} />
                <Button>Add FAQ</Button></form>
              <ul className="mt-3 space-y-2 text-sm">{content.data?.faqs?.map((f: any) => (
                <li key={f.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate">{f.question} {f.isActive ? "" : "(hidden)"}</span>
                  <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ action: "faq-toggle", id: f.id })}>
                    {f.isActive ? "Hide" : "Show"}</Button></li>))}
              </ul></CardContent></Card>
          </div>
        </TabsContent>
        <TabsContent value="finance" className="space-y-5 pt-3 min-w-0">
          <Card><CardHeader><CardTitle>Seller settlements</CardTitle></CardHeader><CardContent className="space-y-3">
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault();
              act.mutate({ action: "settlement-create", sellerId: forms.settleSeller }); }}>
              <select className="h-11 rounded-md border bg-background px-3 text-sm" required value={forms.settleSeller}
                onChange={(e) => setForms({ ...forms, settleSeller: e.target.value })}>
                <option value="">Select seller…</option>
                {finance.data?.sellers?.map((s: any) => <option key={s.id} value={s.id}>{s.businessName}</option>)}
              </select>
              <Button>Create settlement from unpaid payable</Button></form>
            {finance.data?.settlements?.length ? (
            <Table><TableHeader><TableRow><TableHead>Seller</TableHead><TableHead>Amount</TableHead><TableHead>Status</TableHead><TableHead>Reference</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
              <TableBody>{finance.data.settlements.map((s: any) => (
                <TableRow key={s.id}><TableCell>{s.seller.businessName}</TableCell><TableCell>{money(s.amountPaise)}</TableCell>
                  <TableCell><StatusBadge status={s.status} /></TableCell><TableCell>{s.reference ?? "—"}</TableCell>
                  <TableCell>{s.status !== "paid" && <Button size="sm"
                    disabled={act.isPending} onClick={() => act.mutate({ action: "settlement-pay", id: s.id, reference: "manual" })}>Mark paid</Button>}</TableCell></TableRow>))}
              </TableBody></Table>) : <p className="text-sm text-muted-foreground">No settlements yet.</p>}
          </CardContent></Card>
          <h3 className="font-bold">Ledger (append-only)</h3>
          {finance.data?.ledger?.length ? (
          <Table><TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Amount</TableHead><TableHead>Description</TableHead><TableHead>Date</TableHead></TableRow></TableHeader>
            <TableBody>{finance.data.ledger.map((e: any) => (
              <TableRow key={e.id}><TableCell>{e.type}</TableCell><TableCell>{money(e.amountPaise)}</TableCell>
                <TableCell className="whitespace-normal min-w-44">{e.description ?? "—"}</TableCell>
                <TableCell>{formatDateTime(e.createdAt)}</TableCell></TableRow>))}
            </TableBody></Table>) : <EmptyState>No ledger entries yet — place an order first.</EmptyState>}
        </TabsContent>
        <TabsContent value="audit" className="pt-3 min-w-0">
          {auditQ.data?.audit?.length ? (
          <Table><TableHeader><TableRow><TableHead>Action</TableHead><TableHead>Entity</TableHead><TableHead>Details</TableHead><TableHead>When</TableHead></TableRow></TableHeader>
            <TableBody>{auditQ.data.audit.map((a: any) => (
              <TableRow key={a.id}><TableCell>{a.action}</TableCell><TableCell>{a.entity}</TableCell>
                <TableCell className="whitespace-normal min-w-40">{a.details ?? a.entityId ?? "—"}</TableCell>
                <TableCell>{formatDateTime(a.createdAt)}</TableCell></TableRow>))}
            </TableBody></Table>) : <EmptyState>No audit entries yet.</EmptyState>}
        </TabsContent>
        <TabsContent value="settings" className="space-y-5 pt-3 min-w-0">
          <Card><CardHeader><CardTitle>Store settings</CardTitle></CardHeader><CardContent className="space-y-3">
            <Table><TableHeader><TableRow><TableHead>Key</TableHead><TableHead>Value</TableHead></TableRow></TableHeader>
              <TableBody>{settingsQ.data?.settings?.map((s: any) => (
                <TableRow key={s.key}><TableCell className="font-medium">{s.key}</TableCell><TableCell>{s.value}</TableCell></TableRow>))}
              </TableBody></Table>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault();
              act.mutate({ action: "setting", key: forms.setKey, value: forms.setValue }); }}>
              <select className="h-11 rounded-md border bg-background px-3 text-sm" value={forms.setKey}
                onChange={(e) => setForms({ ...forms, setKey: e.target.value })}>
                <option value="commissionBps">commissionBps (1000 = 10%)</option>
                <option value="shippingPaise">shippingPaise</option>
                <option value="freeShipAbovePaise">freeShipAbovePaise</option>
                <option value="storeName">storeName</option>
              </select>
              <Input className="w-44" required placeholder="New value" value={forms.setValue}
                onChange={(e) => setForms({ ...forms, setValue: e.target.value })} />
              <Button>Save setting</Button></form>
            <p className="text-sm text-muted-foreground">Awaiting credentials: Razorpay, Shiprocket, SMTP/email, SMS/OTP, Google login — labelled unavailable in the UI, never faked.</p>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
