"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { Toaster } from "sonner";
import { MotionConfig } from "framer-motion";
import type { MeData } from "@/lib/client";

/**
 * `initialMe` is resolved server-side in the root layout (session cookie ->
 * DB) and seeded into the ["me"] query cache before first render, on both
 * the server render and client hydration. The header therefore paints the
 * correct auth state immediately — avatar when logged in, Login/Sign up
 * when logged out — with no placeholder flash or layout shift. Login,
 * register and logout still invalidate queries, so the header updates
 * from the refetch as before.
 */
export function Providers({ children, initialMe }: { children: React.ReactNode; initialMe: MeData }) {
  const [client] = useState(() => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: false } } });
    queryClient.setQueryData<MeData>(["me"], initialMe);
    return queryClient;
  });
  return (
    <QueryClientProvider client={client}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
      <Toaster richColors position="top-center" />
    </QueryClientProvider>
  );
}
