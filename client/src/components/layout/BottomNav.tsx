import { NavLink } from "react-router-dom";
import { motion } from "framer-motion";
import { Bell, Compass, Home, MessageCircle, PlusSquare, User } from "lucide-react";
import { cn } from "../../utils/cn";
import { useAuth } from "../../hooks/useAuth";

export function BottomNav(): React.ReactElement {
  const { user } = useAuth();
  const profilePath = user ? `/profile/${user.id}` : "/login";

  const items = [
    { to: "/", icon: Home, label: "Home" },
    { to: "/explore", icon: Compass, label: "Explore" },
    { to: "/create", icon: PlusSquare, label: "Create" },
    { to: "/messages", icon: MessageCircle, label: "Messages" },
    { to: "/notifications", icon: Bell, label: "Alerts" },
    { to: profilePath, icon: User, label: "Profile" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-[color:var(--ui-border)] bg-[var(--bg-page)]/90 pb-safe backdrop-blur-xl lg:hidden">
      <ul className="mx-auto flex max-w-lg items-center justify-between px-2 py-2">
        {items.map(({ to, icon: Icon, label }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                cn(
                  "relative flex min-h-12 min-w-12 flex-col items-center justify-center rounded-xl px-2 text-xs font-medium transition-colors",
                  isActive ? "text-[var(--text-primary)]" : "text-muted hover:text-[var(--text-primary)]"
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <motion.span
                      layoutId="navDot"
                      className="absolute -top-1 h-1 w-8 rounded-full gradient-accent"
                    />
                  )}
                  <Icon className="h-6 w-6" aria-hidden />
                  <span className="sr-only">{label}</span>
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
