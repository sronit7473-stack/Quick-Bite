import { useState, useRef, useEffect } from "react";
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from "react-router-dom";
import { Search, ShoppingBag, MapPin, Compass, ReceiptText, User, LogOut, ChevronDown } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import Logo from "../component/Logo.jsx";
import CartDrawer from "../component/CartDrawer.jsx";
import NotificationBell from "../component/NotificationBell.jsx";

// The ordering app: light, search-first, built for browsing and checking out.
const CustomerLayout = () => {
  const { user, logout } = useAuth();
  const { totalItems, openDrawer } = useCart();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get("q") || "");
  const [menu, setMenu] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/restaurants?q=${encodeURIComponent(q.trim())}` : "/restaurants");
  };

  const isCustomer = !user || user.role === "customer";

  return (
    <div className="min-h-screen flex flex-col bg-paper-dim/60 pb-16 md:pb-0">
      <header className="sticky top-0 z-40 bg-paper/95 backdrop-blur border-b border-ink/10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center gap-4">
          <Logo />

          <span className="hidden lg:flex items-center gap-1.5 text-xs text-ink/60 bg-paper-dim rounded-full px-3 py-1.5">
            <MapPin size={13} className="text-chili" /> Itahari
          </span>

          <form onSubmit={submit} className="flex-1 max-w-xl mx-auto hidden sm:block">
            <div className="flex items-center bg-paper-dim rounded-full px-4 focus-within:ring-2 ring-chili/40 transition">
              <Search size={16} className="text-ink/40" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search restaurants, cafes, hotels..."
                className="w-full bg-transparent py-2.5 px-2 text-sm outline-none"
              />
            </div>
          </form>

          <div className="flex items-center gap-4 ml-auto sm:ml-0">
            <NavLink
              to="/restaurants"
              className="hidden md:block text-sm text-ink/70 hover:text-ink"
            >
              Explore
            </NavLink>
            {user?.role === "customer" && (
              <NavLink to="/orders" className="hidden md:block text-sm text-ink/70 hover:text-ink">
                My orders
              </NavLink>
            )}

            {user && <NotificationBell tone="light" />}

            {isCustomer && (
              <button onClick={openDrawer} className="relative" aria-label="Cart">
                <ShoppingBag size={21} className="text-ink/80 hover:text-ink" />
                {totalItems > 0 && (
                  <span className="absolute -top-2 -right-2 bg-chili text-paper text-[10px] min-w-4 h-4 px-1 rounded-full flex items-center justify-center">
                    {totalItems}
                  </span>
                )}
              </button>
            )}

            {user ? (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setMenu((m) => !m)}
                  className="flex items-center gap-2 rounded-full bg-paper-dim pl-1 pr-2.5 py-1"
                >
                  <span className="w-7 h-7 rounded-full bg-ink text-paper text-xs flex items-center justify-center font-medium">
                    {user.name?.[0]?.toUpperCase()}
                  </span>
                  <ChevronDown size={14} className="text-ink/50" />
                </button>
                {menu && (
                  <div className="absolute right-0 mt-2 w-48 bg-paper border border-ink/10 rounded-lg shadow-xl overflow-hidden text-sm">
                    <p className="px-4 py-3 border-b border-ink/10">
                      <span className="block font-medium truncate">{user.name}</span>
                      <span className="text-xs text-ink/50 capitalize">{user.role}</span>
                    </p>
                    {user.role === "customer" ? (
                      <>
                        <Link to="/orders" onClick={() => setMenu(false)} className="block px-4 py-2.5 hover:bg-paper-dim">My orders</Link>
                        <Link to="/profile" onClick={() => setMenu(false)} className="block px-4 py-2.5 hover:bg-paper-dim">Profile</Link>
                      </>
                    ) : (
                      <Link
                        to={user.role === "restaurant" ? "/restaurant/dashboard" : `/${user.role}/dashboard`}
                        onClick={() => setMenu(false)}
                        className="block px-4 py-2.5 hover:bg-paper-dim"
                      >
                        Open dashboard
                      </Link>
                    )}
                    <button onClick={logout} className="w-full text-left px-4 py-2.5 hover:bg-paper-dim flex items-center gap-2 text-chili">
                      <LogOut size={14} /> Log out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                <Link to="/login" className="text-sm text-ink/70 hover:text-ink">Log in</Link>
                <Link to="/register" className="text-sm bg-chili hover:bg-chili-dark text-paper px-4 py-1.5 rounded-full">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>

        {/* mobile search */}
        <form onSubmit={submit} className="sm:hidden px-4 pb-3">
          <div className="flex items-center bg-paper-dim rounded-full px-4">
            <Search size={16} className="text-ink/40" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search food or restaurants"
              className="w-full bg-transparent py-2.5 px-2 text-sm outline-none"
            />
          </div>
        </form>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* mobile bottom tab bar */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-paper border-t border-ink/10 grid grid-cols-4 text-[11px]">
        {[
          { to: "/restaurants", label: "Explore", icon: Compass },
          { to: user ? "/orders" : "/login", label: "Orders", icon: ReceiptText },
        ].map(({ to, label, icon: Icon }) => (
          <NavLink
            key={label}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2.5 ${isActive ? "text-chili" : "text-ink/50"}`
            }
          >
            <Icon size={19} /> {label}
          </NavLink>
        ))}
        <button onClick={openDrawer} className="flex flex-col items-center gap-0.5 py-2.5 text-ink/50 relative">
          <ShoppingBag size={19} /> Cart
          {totalItems > 0 && (
            <span className="absolute top-1.5 left-1/2 ml-2 bg-chili text-paper text-[9px] min-w-3.5 h-3.5 px-1 rounded-full flex items-center justify-center">
              {totalItems}
            </span>
          )}
        </button>
        <NavLink
          to={user ? (user.role === "customer" ? "/profile" : "/") : "/login"}
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 py-2.5 ${isActive ? "text-chili" : "text-ink/50"}`
          }
        >
          <User size={19} /> {user ? "Profile" : "Log in"}
        </NavLink>
      </nav>

      <CartDrawer />
    </div>
  );
};

export default CustomerLayout;
