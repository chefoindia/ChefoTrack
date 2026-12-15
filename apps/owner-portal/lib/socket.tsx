"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { API_ORIGIN, getAccessToken, refreshAccessToken } from "./api";
import { useAuth } from "./auth";

export type SocketStatus = "connecting" | "connected" | "disconnected";

interface SocketValue {
  socket: Socket | null;
  status: SocketStatus;
}

const SocketContext = createContext<SocketValue>({ socket: null, status: "disconnected" });

/* One Socket.IO connection per signed-in tab. The token is read on every (re)connect, so a refreshed
   access token is picked up automatically; a rejected handshake ("UNAUTHORIZED") triggers one refresh
   and a reconnect. Rooms are assigned by the server from the token — the client never asks for one. */
export function SocketProvider({ children }: { children: ReactNode }) {
  const { status: authStatus, me } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<SocketStatus>("disconnected");
  const authFailures = useRef(0);
  const userId = me?.user._id;

  useEffect(() => {
    if (authStatus !== "authenticated" || !userId) return;
    // Same origin as the page unless NEXT_PUBLIC_API_DIRECT is set (see lib/api.ts).
    const s = io(API_ORIGIN || window.location.origin, {
      path: "/socket.io",
      withCredentials: true,
      auth: (cb) => cb({ token: getAccessToken() }),
      reconnectionDelay: 1500,
      reconnectionDelayMax: 15000,
    });
    setStatus("connecting");
    s.on("connect", () => {
      authFailures.current = 0;
      setStatus("connected");
    });
    s.on("disconnect", () => setStatus("disconnected"));
    s.io.on("reconnect_attempt", () => setStatus("connecting"));
    s.on("connect_error", async (err) => {
      setStatus("disconnected");
      if (err?.message === "UNAUTHORIZED" && authFailures.current < 3) {
        authFailures.current += 1;
        const t = await refreshAccessToken();
        if (t) s.connect();
      }
    });
    setSocket(s);
    return () => {
      s.removeAllListeners();
      s.io.removeAllListeners();
      s.disconnect();
      setSocket(null);
      setStatus("disconnected");
    };
  }, [authStatus, userId]);

  return <SocketContext.Provider value={{ socket, status }}>{children}</SocketContext.Provider>;
}

export const useSocket = () => useContext(SocketContext);

/** Subscribe to a server event for the lifetime of the component. */
export function useSocketEvent<T = unknown>(event: string, handler: (payload: T) => void) {
  const { socket } = useSocket();
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    if (!socket) return;
    const fn = (p: T) => ref.current(p);
    socket.on(event, fn);
    return () => {
      socket.off(event, fn);
    };
  }, [socket, event]);
}

/** Subscribe one handler to several server events. */
export function useSocketEvents(events: readonly string[], handler: (event: string, payload: unknown) => void) {
  const { socket } = useSocket();
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  const key = events.join("|");
  useEffect(() => {
    if (!socket) return;
    const names = key.split("|");
    const fns = names.map((ev) => {
      const fn = (p: unknown) => ref.current(ev, p);
      socket.on(ev, fn);
      return [ev, fn] as const;
    });
    return () => {
      fns.forEach(([ev, fn]) => socket.off(ev, fn));
    };
  }, [socket, key]);
}
