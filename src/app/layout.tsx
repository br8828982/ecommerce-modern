import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/header";
import { BottomNav } from "@/components/bottom-nav";
import { CartSheetProvider } from "@/components/cart-sheet";
import { AuthSheetProvider } from "@/components/auth-sheet";
import { NavProgress } from "@/components/nav-progress";
import { Separator } from "@/components/ui/separator";
import { currentUser, publicUser } from "@/lib/auth";
import type { MeData } from "@/lib/client";
export const metadata: Metadata = { title: "My Store — Multi-vendor Marketplace", description: "Shop from many sellers in one place." };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Resolve auth on the server so the header's first paint is already
  // correct (no avatar-placeholder -> Login/Sign up flash). No session
  // cookie means no DB hit; a DB hiccup falls back to logged-out UI
  // instead of failing the whole page.
  const user = await currentUser().catch(() => null);
  const initialMe: MeData = { user: user ? publicUser(user) : null };
  return (
    <html lang="en">
      <body>
        <Providers initialMe={initialMe}>
          <AuthSheetProvider>
          <CartSheetProvider>
          <NavProgress />
          <Header />
          {/* Bottom padding on mobile clears the fixed bottom nav */}
          <main className="mx-auto w-full max-w-7xl px-4 pt-6 pb-28 min-h-[70vh] md:pb-6">{children}</main>
          <footer className="border-t">
            <div className="mx-auto max-w-7xl px-4 pt-8 pb-28 text-sm text-muted-foreground space-y-3 md:pb-8">
              <p className="font-semibold text-foreground">My Store.</p>
              <Separator />
              <p>Multi-vendor marketplace · Cash on Delivery available · Online payment (Razorpay) awaiting credentials.</p>
            </div>
          </footer>
          <BottomNav />
          </CartSheetProvider>
          </AuthSheetProvider>
        </Providers>
      </body>
    </html>
  );
}
