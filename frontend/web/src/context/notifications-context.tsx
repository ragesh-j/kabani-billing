"use client";

import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { toast } from "sonner";
import { api, tokenStore } from "@/lib/api";
import { AppNotification } from "@/lib/types";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

type State = {
  items: AppNotification[];
  unreadCount: number;
  markRead: (id: string) => void;
  markAllRead: () => void;
};

const NotificationsContext = createContext<State | null>(null);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = useCallback(async () => {
    try {
      const data = await api<{ items: AppNotification[]; unreadCount: number }>("/api/notifications");
      setItems(data.items);
      setUnreadCount(data.unreadCount);
    } catch {
      // The bell is non-critical, so fail quietly
    }
  }, []);

  useEffect(() => {
    // The token is verified by the gateway during the handshake
    const socket = io(BASE, { auth: (cb) => cb({ token: tokenStore.get() }) });

    // Runs on first connect and every reconnect, so anything missed while offline appears
    socket.on("connect", load);

    socket.on("notification:new", (n: AppNotification) => {
  setItems((list) => (list.some((x) => x.id === n.id) ? list : [n, ...list].slice(0, 30)));
  setUnreadCount((c) => c + 1);

  toast.success(n.title, { description: n.message });
});

    return () => {
      socket.disconnect();
    };
  }, [load]);

  const markRead = useCallback((id: string) => {
    setItems((list) => list.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    api(`/api/notifications/${id}/read`, { method: "PATCH" }).catch(load); // resync on failure
  }, [load]);

  const markAllRead = useCallback(() => {
    setItems((list) => list.map((n) => ({ ...n, read: true })));
    setUnreadCount(0);
    api("/api/notifications/read-all", { method: "PATCH" }).catch(load);
  }, [load]);

  return (
    <NotificationsContext.Provider value={{ items, unreadCount, markRead, markAllRead }}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) throw new Error("useNotifications must be used inside NotificationsProvider");
  return ctx;
}