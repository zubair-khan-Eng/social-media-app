import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { BottomNav } from "./BottomNav";
import { Sidebar } from "./Sidebar";
import { PageTransition } from "../ui/PageTransition";
import { SocketProvider } from "../../contexts/SocketContext";
import { useAppDispatch } from "../../store/hooks";
import { logout } from "../../store/slices/authSlice";
import { useSocketContext } from "../../contexts/SocketContext";
import toast from "react-hot-toast";

function NotificationListener(): null {
  const socket = useSocketContext();
  useEffect(() => {
    if (!socket) return;
    const onNotif = (payload: { type?: string }): void => {
      toast.success("New notification", { icon: "✨" });
      window.dispatchEvent(new CustomEvent("notifications:refresh"));
      void payload;
    };
    socket.on("notification", onNotif);
    return () => {
      socket.off("notification", onNotif);
    };
  }, [socket]);
  return null;
}

export function MainLayout(): React.ReactElement {
  const location = useLocation();
  const dispatch = useAppDispatch();

  useEffect(() => {
    const onLogout = (): void => {
      dispatch(logout());
    };
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, [dispatch]);

  return (
    <SocketProvider>
      <NotificationListener />
      <div className="flex min-h-dvh bg-page">
        <Sidebar />
        <main className="relative flex min-h-dvh flex-1 flex-col pb-24 lg:ml-64 lg:pb-10">
          <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[var(--ui-orbs)]">
            <div className="absolute -left-40 top-20 h-72 w-72 rounded-full bg-violet-600/20 blur-[100px]" />
            <div className="absolute -right-40 bottom-40 h-80 w-80 rounded-full bg-blue-600/15 blur-[110px]" />
          </div>
          <div className="relative z-10 mx-auto w-full max-w-2xl flex-1 px-4 pt-6 sm:px-6">
            <AnimatePresence mode="wait">
              <PageTransition key={location.pathname}>
                <Outlet />
              </PageTransition>
            </AnimatePresence>
          </div>
        </main>
        <BottomNav />
      </div>
    </SocketProvider>
  );
}
