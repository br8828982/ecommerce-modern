"use client";
import { EmptyState } from "@/components/empty-state";
import { formatDate, formatDateTime } from "@/lib/format";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { useMe } from "@/components/header";
import { LoginButton } from "@/components/auth-sheet";
import { api } from "@/lib/client";
import { money } from "@/lib/utils";

const Empty = ({ children }: { children: React.ReactNode }) => (
  <EmptyState>{children}</EmptyState>
);

export default function Account() {
  const qc = useQueryClient();
  const router = useRouter();
  const { data: me, isLoading } = useMe();
  const user = me?.user;
  const orders = useQuery({ queryKey: ["orders"], queryFn: () => api("/api/orders"), enabled: !!user });
  const addresses = useQuery({ queryKey: ["addresses"], queryFn: () => api("/api/addresses"), enabled: !!user });
  const returns = useQuery({ queryKey: ["returns"], queryFn: () => api("/api/returns"), enabled: !!user });
  const tickets = useQuery({ queryKey: ["support"], queryFn: () => api("/api/support"), enabled: !!user });
  const notifs = useQuery({ queryKey: ["notifications"], queryFn: () => api("/api/notifications"), enabled: !!user });
  const security = useQuery({ queryKey: ["security"], queryFn: () => api("/api/account/security"), enabled: !!user });
  const [ticketForm, setTicketForm] = useState({ subject: "", message: "" });
  const [reply, setReply] = useState<Record<string, string>>({});
  const [pw, setPw] = useState({ current: "", next: "", deletePw: "", name: "" });

  const mut = (fn: (v: any) => Promise<any>, keys: string[], msg: string) => ({
    mutationFn: fn,
    onSuccess: () => { keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] })); toast.success(msg); },
    onError: (e: Error) => toast.error(e.message),
  });
  const setDefault = useMutation(mut((id: string) => api("/api/addresses", { method: "PATCH", body: JSON.stringify({ id }) }), ["addresses"], "Default address updated"));
  const createTicket = useMutation(mut(() => api("/api/support", { method: "POST",
    body: JSON.stringify({ action: "create", subject: ticketForm.subject, message: ticketForm.message }) }), ["support"], "Ticket created"));
  const replyTicket = useMutation(mut((id: string) => api("/api/support", { method: "POST",
    body: JSON.stringify({ action: "reply", ticketId: id, message: reply[id] }) }), ["support"], "Reply sent"));
  const markRead = useMutation(mut(() => api("/api/notifications", { method: "POST" }), ["notifications"], "Marked all read"));
  const sec = useMutation(mut((v: any) => api("/api/account/security", { method: "POST", body: JSON.stringify(v) }),
    ["security", "me"], "Done"));

  if (isLoading) return <Skeleton className="h-64 w-full rounded-xl" />;
  if (!user) return <Empty><p className="mb-4">Please login to see your account.</p>
    <LoginButton /></Empty>;

  return (
    <div className="space-y-5 min-w-0">
      <div><h1 className="text-2xl font-bold">My account</h1>
        <p className="text-sm text-muted-foreground break-words">{user.name} · {user.email} · {user.role}
          {user.seller ? ` · Seller: ${user.seller.businessName} (${user.seller.status})` : ""}</p></div>
      <Tabs defaultValue="orders">
        <TabsList>
          <TabsTrigger value="orders">Orders</TabsTrigger>
          <TabsTrigger value="addresses">Addresses</TabsTrigger>
          <TabsTrigger value="returns">Returns</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
          <TabsTrigger value="notifications">Notifications{notifs.data?.unread ? ` (${notifs.data.unread})` : ""}</TabsTrigger>
          <TabsTrigger value="security">Profile &amp; security</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="pt-3 min-w-0">
          {orders.isLoading ? <Skeleton className="h-40 w-full" /> : orders.data?.orders?.length ? (
            <Table><TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Items</TableHead><TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead>Payment</TableHead></TableRow></TableHeader>
              <TableBody>{orders.data.orders.map((o: any) => (
                <TableRow key={o.id}>
                  <TableCell><Link className="font-medium text-primary hover:underline" href={`/orders/${o.id}`}>{o.orderNumber}</Link>
                    <span className="block text-xs text-muted-foreground">{formatDate(o.createdAt)}</span></TableCell>
                  <TableCell className="whitespace-normal min-w-40">{o.items.map((i: any) => `${i.productName} ×${i.qty}`).join(", ")}</TableCell>
                  <TableCell>{money(o.totalPaise)}</TableCell>
                  <TableCell><StatusBadge status={o.status} /></TableCell>
                  <TableCell>{o.paymentMethod.toUpperCase()} <StatusBadge status={o.paymentStatus} /></TableCell>
                </TableRow>))}
              </TableBody></Table>
          ) : <Empty>No orders yet.</Empty>}
        </TabsContent>

        <TabsContent value="addresses" className="pt-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {addresses.data?.addresses?.map((a: any) => (
              <Card key={a.id} className="py-4"><CardContent className="px-4 text-sm space-y-1">
                <p className="font-medium">{a.name} {a.isDefault && <Badge variant="secondary">Default</Badge>}</p>
                <p className="text-muted-foreground">{a.line1}{a.line2 ? ", " + a.line2 : ""}, {a.city}, {a.state} — {a.pincode}</p>
                <p className="text-muted-foreground">{a.phone}</p>
                {!a.isDefault && <Button size="sm" variant="outline" onClick={() => setDefault.mutate(a.id)}>Make default</Button>}
              </CardContent></Card>
            ))}
            {!addresses.data?.addresses?.length && <p className="text-sm text-muted-foreground">No saved addresses yet — your checkout address will be saved automatically.</p>}
          </div>
        </TabsContent>

        <TabsContent value="returns" className="pt-3 min-w-0">
          {returns.data?.returns?.length ? (
            <Table><TableHeader><TableRow><TableHead>Order</TableHead><TableHead>Item</TableHead><TableHead>Reason</TableHead><TableHead>Status</TableHead><TableHead>Refund</TableHead></TableRow></TableHeader>
              <TableBody>{returns.data.returns.map((r: any) => (
                <TableRow key={r.id}><TableCell>{r.order.orderNumber}</TableCell>
                  <TableCell className="whitespace-normal min-w-40">{r.orderItem.productName}</TableCell>
                  <TableCell>{r.reason}</TableCell><TableCell><StatusBadge status={r.status} /></TableCell>
                  <TableCell>{r.refundPaise ? money(r.refundPaise) : "—"}</TableCell></TableRow>))}
              </TableBody></Table>
          ) : <Empty>No returns yet. Open an order to request a return for an item.</Empty>}
        </TabsContent>

        <TabsContent value="support" className="space-y-4 pt-3 min-w-0">
          <Card><CardHeader><CardTitle>New support ticket</CardTitle></CardHeader><CardContent>
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); createTicket.mutate(undefined as any); }}>
              <div><Label htmlFor="account-subject-1">Subject</Label><Input id="account-subject-1" value={ticketForm.subject} required
                onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })} placeholder="e.g. Delivery is late" /></div>
              <div><Label htmlFor="account-message-2">Message</Label><Textarea id="account-message-2" value={ticketForm.message} required
                onChange={(e) => setTicketForm({ ...ticketForm, message: e.target.value })} /></div>
              <Button disabled={createTicket.isPending}>Create ticket</Button>
            </form></CardContent></Card>
          {tickets.data?.tickets?.length ? tickets.data.tickets.map((t: any) => (
            <Card key={t.id}><CardHeader><CardTitle className="flex flex-wrap items-center gap-2 text-base">
              {t.subject} <StatusBadge status={t.status} /></CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                {t.messages.map((m: any) => (
                  <div key={m.id} className={`rounded-lg border p-3 ${m.isAdmin ? "bg-muted/60" : ""}`}>
                    <p className="text-xs text-muted-foreground">{m.isAdmin ? "Support team" : "You"} · {formatDateTime(m.createdAt)}</p>
                    <p className="whitespace-pre-wrap break-words">{m.body}</p>
                  </div>))}
                {t.status !== "closed" && (
                  <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); replyTicket.mutate(t.id); }}>
                    <Input value={reply[t.id] ?? ""} required placeholder="Reply…"
                      onChange={(e) => setReply({ ...reply, [t.id]: e.target.value })} />
                    <Button variant="outline">Send</Button>
                  </form>)}
              </CardContent></Card>
          )) : <Empty>No support tickets yet.</Empty>}
        </TabsContent>

        <TabsContent value="notifications" className="space-y-3 pt-3 min-w-0">
          {!!notifs.data?.unread && <Button size="sm" variant="outline" onClick={() => markRead.mutate(undefined as any)}>Mark all read</Button>}
          {notifs.data?.notifications?.length ? notifs.data.notifications.map((n: any) => (
            <Card key={n.id} className="py-3"><CardContent className="px-4 text-sm">
              <p className="font-medium">{n.title} {!n.isRead && <Badge>New</Badge>}</p>
              <p className="text-muted-foreground break-words">{n.body}</p>
              <p className="text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
            </CardContent></Card>
          )) : <Empty>No notifications yet.</Empty>}
        </TabsContent>

        <TabsContent value="security" className="space-y-4 pt-3 min-w-0">
          <Card><CardHeader><CardTitle>Profile</CardTitle></CardHeader><CardContent>
            <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault();
              sec.mutate({ action: "update-profile", name: pw.name || user.name }); }}>
              <Input className="w-64" placeholder={user.name} value={pw.name}
                onChange={(e) => setPw({ ...pw, name: e.target.value })} />
              <Button variant="outline">Save name</Button>
            </form>
            <p className="mt-2 text-sm text-muted-foreground">{user.email} · role: {user.role}</p>
          </CardContent></Card>

          <Card><CardHeader><CardTitle>Change password</CardTitle></CardHeader><CardContent>
            <form className="space-y-3 max-w-md" onSubmit={(e) => { e.preventDefault();
              sec.mutate({ action: "change-password", currentPassword: pw.current, newPassword: pw.next }); }}>
              <div><Label htmlFor="account-current-password-3">Current password</Label><Input id="account-current-password-3" type="password" required value={pw.current}
                onChange={(e) => setPw({ ...pw, current: e.target.value })} /></div>
              <div><Label htmlFor="account-new-password-4">New password</Label><Input id="account-new-password-4" type="password" required minLength={8} value={pw.next}
                onChange={(e) => setPw({ ...pw, next: e.target.value })} /></div>
              <Button>Change password</Button>
              <p className="text-xs text-muted-foreground">Other sessions will be signed out.</p>
            </form></CardContent></Card>

          <Card><CardHeader><CardTitle>Sessions / devices</CardTitle></CardHeader><CardContent className="min-w-0">
            {security.data?.sessions?.length ? (
              <Table><TableHeader><TableRow><TableHead>Device</TableHead><TableHead>IP</TableHead><TableHead>Created</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>{security.data.sessions.map((s: any) => (
                  <TableRow key={s.id}>
                    <TableCell className="whitespace-normal min-w-44 break-all">{s.userAgent ?? "Unknown device"}{s.current && <span className="font-semibold"> (this device)</span>}</TableCell>
                    <TableCell>{s.ip ?? "—"}</TableCell>
                    <TableCell>{formatDateTime(s.createdAt)}</TableCell>
                    <TableCell><StatusBadge status="active" /></TableCell>
                    <TableCell>{!s.current && <Button size="sm" variant="destructive"
                      onClick={() => sec.mutate({ action: "revoke-session", id: s.id })}>Revoke</Button>}</TableCell>
                  </TableRow>))}
                </TableBody></Table>
            ) : <Empty>No active sessions.</Empty>}
          </CardContent></Card>

          <Card className="border-destructive/50"><CardHeader><CardTitle>Delete account</CardTitle></CardHeader><CardContent>
            <form className="space-y-3 max-w-md" onSubmit={(e) => { e.preventDefault();
              if (confirm("Delete your account permanently? Orders stay for records but your profile is removed."))
                sec.mutate({ action: "delete-account", password: pw.deletePw },
                  { onSuccess: () => { qc.invalidateQueries(); router.push("/"); } }); }}>
              <div><Label htmlFor="account-confirm-password-5">Confirm password</Label><Input id="account-confirm-password-5" type="password" required value={pw.deletePw}
                onChange={(e) => setPw({ ...pw, deletePw: e.target.value })} /></div>
              <Button variant="destructive">Delete my account</Button>
            </form></CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
