import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { io, type Socket } from "socket.io-client";
import { useAppSelector } from "../store/hooks";
import { resolveSocketOrigin } from "../utils/socketUrl";

const SocketContext = createContext<Socket | null>(null);

export function SocketProvider({ children }: { children: ReactNode }): React.ReactElement {
  const token = useAppSelector((s) => s.auth.token);
  const [socket, setSocket] = useState<Socket | null>(null);

  const socketOrigin = useMemo(() => resolveSocketOrigin(), []);

  useEffect(() => {
    if (!token) {
      setSocket((prev) => {
        prev?.disconnect();
        return null;
      });
      return;
    }
    if (!socketOrigin) {
      return;
    }
    const s = io(socketOrigin, {
      path: "/socket.io",
      auth: { token },
      transports: ["websocket", "polling"],
    });
    setSocket(s);
    return () => {
      s.disconnect();
    };
  }, [token, socketOrigin]);

  const value = useMemo(() => socket, [socket]);
  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocketContext(): Socket | null {
  return useContext(SocketContext);
}
