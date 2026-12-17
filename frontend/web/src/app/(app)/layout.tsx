"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";
import { AppShell } from "@/components/app-shell";
import { NotificationsProvider } from "@/context/notifications-context";
export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center" role="status" aria-label="Loading">
        <Loader2 className="animate-spin text-indigo-600" />
      </div>
    );
  }

  return <NotificationsProvider> 
               <AppShell>{children}</AppShell>;
          </NotificationsProvider>;
}