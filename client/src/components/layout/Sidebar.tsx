import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { Bell, Compass, Home, LogOut, MessageCircle, PlusSquare, Settings, SunMoon, User } from "lucide-react";
import { cn } from "../../utils/cn";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { logout } from "../../store/slices/authSlice";
import { toggleTheme } from "../../store/slices/uiSlice";
import { useNavigate } from "react-router-dom";

const links = [
  { to: "/", icon: Home, label: "Home", end: true },
  { to: "/explore", icon: Compass, label: "Explore", end: false },
  { to: "/create", icon: PlusSquare, label: "Create", end: false },
  { to: "/messages", icon: MessageCircle, label: "Messages", end: false },
  { to: "/notifications", icon: Bell, label: "Notifications", end: false },
  { to: "/profile/me", icon: User, label: "Profile", end: false },
  { to: "/settings", icon: Settings, label: "Settings", end: false },
];

export function Sidebar(): React.ReactElement {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);

  return (
    <aside className="fixed left-0 top-0 z-30 hidden h-dvh w-64 flex-col border-r border-[color:var(--ui-border)] bg-[var(--bg-page)]/85 px-4 py-8 backdrop-blur-xl lg:flex">
      <div className="mb-10 px-2">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl gradient-accent shadow-lg shadow-violet-500/30" />
          <div>
            <p className="text-lg font-bold tracking-tight">Nebula</p>
            <p className="text-muted text-xs">Social</p>
          </div>
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {links.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to === "/profile/me" && user ? `/profile/${user.id}` : to}
            end={end}
            className={({ isActive }) =>
              cn(
                "group flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[color:var(--ui-nav-active)] text-[var(--text-primary)] shadow-inner"
                  : "text-muted hover:bg-[color:var(--ui-hover)] hover:text-[var(--text-primary)]"
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={cn("h-5 w-5", isActive && "text-violet-600 dark:text-violet-300")} />
                {label}
                {isActive && (
                  <motion.span
                    layoutId="sidebarActive"
                    className="ml-auto h-2 w-2 rounded-full bg-gradient-to-br from-violet-400 to-blue-500"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto space-y-2 border-t border-[color:var(--ui-border)] pt-4">
        <button
          type="button"
          onClick={() => dispatch(toggleTheme())}
          className="flex w-full min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-[color:var(--ui-hover)] hover:text-[var(--text-primary)]"
        >
          <SunMoon className="h-5 w-5" />
          Theme
        </button>
        <button
          type="button"
          onClick={() => {
            dispatch(logout());
            navigate("/login");
          }}
          className="flex w-full min-h-11 items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-rose-400 hover:bg-rose-500/10"
        >
          <LogOut className="h-5 w-5" />
          Log out
        </button>
      </div>
    </aside>
  );
}
