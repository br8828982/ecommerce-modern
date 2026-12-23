import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/header";
import { Separator } from "@/components/ui/separator";
export const metadata: Metadata = { title: "My Store — Multi-vendor Marketplace", description: "Shop from many sellers in one place." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <Header />
          <main className="mx-auto w-full max-w-7xl px-4 py-6 min-h-[70vh]">{children}</main>
          <footer className="border-t">
            <div className="mx-auto max-w-7xl px-4 py-8 text-sm text-muted-foreground space-y-3">
              <p className="font-semibold text-foreground">My Store.</p>
              <Separator />
              <p>Multi-vendor marketplace · Cash on Delivery available · Online payment (Razorpay) awaiting credentials.</p>
            </div>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
