import { useState, useEffect } from "react";
import { NavLink, Outlet, Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  UtensilsCrossed,
  Store,
  Bike,
  Users,
  UserCog,
  LogOut,
  Menu,
  X,
  ExternalLink,
  Clock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import Logo from "../component/Logo.jsx";
import NotificationBell from "../component/NotificationBell.jsx";

const navByRole = {
  restaurant: [
    { to: "/restaurant/dashboard", label: "Overview", icon: LayoutDashboard },
    { to: "/restaurant/orders", label: "Orders", icon: ClipboardList },
    { to: "/restaurant/menu", label: "Menu", icon: UtensilsCrossed },
    { to: "/restaurant/profile", label: "Restaurant", icon: Store },
  ],
  rider: [{ to: "/rider/dashboard", label: "Deliveries", icon: Bike }],
  admin: [{ to: "/admin/dashboard", label: "Platform", icon: Users }],
};

const roleLabel = { restaurant: "Restaurant console", rider: "Rider console", admin: "Admin console" };

// Back-office shell for restaurant owners, riders and admins: dark sidebar, work-focused.
const DashboardLayout = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const items = [...(navByRole[user?.role] || []), { to: "/account", label: "Account", icon: UserCog }];

  useEffect(() => setOpen(false), [pathname]);

  // live clock for the header, ticks twice a minute
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);
  const current = items.find((i) => i.to === pathname);

  const Sidebar = (
    <div className="h-full flex flex-col bg-ink text-paper">
      <div className="h-16 px-5 flex items-center justify-between border-b border-paper/10">
        <Logo dark to="/" />
        <button className="lg:hidden text-paper/60" onClick={() => setOpen(false)} aria-label="Close menu">
          <X size={20} />
        </button>
      </div>
      <p className="px-5 pt-5 pb-2 text-[11px] uppercase tracking-wider text-paper/40">
        {roleLabel[user?.role]}
      </p>
      <nav className="px-3 space-y-1 flex-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                isActive ? "bg-chili text-paper" : "text-paper/65 hover:bg-paper/10 hover:text-paper"
              }`
            }
          >
            <Icon size={17} /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="p-4 border-t border-paper/10">
        <div className="flex items-center gap-3">
          <span className="w-9 h-9 rounded-full bg-mango text-ink font-semibold flex items-center justify-center">
            {user?.name?.[0]?.toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="text-sm truncate">{user?.name}</p>
            <p className="text-xs text-paper/40 truncate">{user?.email}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="mt-3 w-full flex items-center justify-center gap-2 text-sm border border-paper/20 rounded-lg py-2 hover:bg-paper/10"
        >
          <LogOut size={14} /> Log out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper-dim/50 lg:grid lg:grid-cols-[250px_1fr]">
      <aside className="hidden lg:block sticky top-0 h-screen">{Sidebar}</aside>

      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-64 max-w-[80%]">{Sidebar}</div>
          <div className="flex-1 bg-ink/50" onClick={() => setOpen(false)} />
        </div>
      )}

      <div className="min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-paper/95 backdrop-blur border-b border-ink/10 px-4 md:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button className="lg:hidden p-2 -ml-2" onClick={() => setOpen(true)} aria-label="Open menu">
              <Menu size={22} />
            </button>
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-ink/55 truncate">{roleLabel[user?.role]}</p>
              <p className="text-sm font-semibold text-ink leading-tight truncate">{current?.label || "Dashboard"}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden md:flex items-center gap-2 font-mono text-[11px] text-ink/65 border border-ink/15 rounded-full px-3 py-1.5 bg-paper">
              <Clock size={12} className="text-chili" />
              {now.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}
              <span className="text-ink/30">|</span>
              {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </div>
            <Link to="/" className="hidden sm:flex items-center gap-1.5 text-sm text-ink/70 hover:text-ink border border-ink/15 hover:border-ink/35 rounded-full px-3.5 py-1.5 transition-colors">
              View site <ExternalLink size={13} />
            </Link>
            <NotificationBell tone="light" />
            <Link to="/account" className="flex items-center gap-2.5 pl-3 border-l border-ink/10" title="Account">
              <span className="w-9 h-9 rounded-full bg-gradient-to-br from-mango to-chili text-ink font-semibold flex items-center justify-center">
                {user?.name?.[0]?.toUpperCase()}
              </span>
              <span className="hidden xl:block leading-tight">
                <span className="block text-sm text-ink max-w-32 truncate">{user?.name}</span>
                <span className="block font-mono text-[10px] uppercase tracking-wider text-ink/55">{user?.role}</span>
              </span>
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;