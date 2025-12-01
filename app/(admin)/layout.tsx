"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { AppSidebar } from "@/components/app-sidebar";
import { Header } from "@/components/header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { useSession } from "next-auth/react";
import { NavigationOptimizer } from "@/lib/navigation-optimizer";

// Lazy load sidebar for faster initial load
const AppSidebarLazy = dynamic(() => Promise.resolve(AppSidebar), {
  ssr: false,
  loading: () => (
    <div className="w-64 border-r bg-[#1a3a5a] flex items-center justify-center">
      <div className="h-8 w-8 border-t-2 border-primary animate-spin rounded-full"></div>
    </div>
  ),
});

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [mounted, setMounted] = useState(false);

  // Track if component is mounted to prevent hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && status === "unauthenticated") {
      router.replace("/login");
    }
  }, [mounted, status, router]);

  // Show minimal loading state - don't block navigation
  if (!mounted) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="relative h-20 w-20">
          <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin"></div>
        </div>
      </div>
    );
  }

  // Show layout immediately if authenticated, don't wait for full session load
  if (status === "loading") {
    return (
      <>
        <NavigationOptimizer />
        <SidebarProvider>
          <AppSidebar />
          <SidebarInset>
            <Header />
            <main className="flex flex-1 flex-col gap-4 p-4 pt-0 bg-transparent">
              <div className="flex items-center justify-center min-h-[400px]">
                <div className="relative h-12 w-12">
                  <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin"></div>
                </div>
              </div>
            </main>
          </SidebarInset>
        </SidebarProvider>
      </>
    );
  }

  // Don't render if not authenticated
  if (status === "unauthenticated" || !session) {
    return null;
  }

  return (
    <>
      <NavigationOptimizer />
      <SidebarProvider>
        <Suspense fallback={<div className="w-64 border-r bg-[#1a3a5a] flex items-center justify-center"><div className="h-8 w-8 border-t-2 border-primary animate-spin rounded-full"></div></div>}>
          <AppSidebarLazy />
        </Suspense>
        <SidebarInset>
          <Header />
          <main className="flex flex-1 flex-col gap-4 p-4 pt-0 bg-transparent">
            <Suspense fallback={<div className="flex items-center justify-center min-h-[400px]"><div className="h-12 w-12 border-t-2 border-primary animate-spin rounded-full"></div></div>}>
              {children}
            </Suspense>
          </main>
        </SidebarInset>
      </SidebarProvider>
    </>
  );
}
