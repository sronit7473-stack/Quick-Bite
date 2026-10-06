import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useCart } from "../context/CartContext.jsx";
import { UtensilsCrossed, LogOut, Phone, ShoppingCart } from "lucide-react";
import CartDrawer from "../component/CartDrawer.jsx";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/restaurants", label: "Restaurants" },
];

const MainLayout = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const { totalItems, openDrawer } = useCart();

  return (
    <div className="min-h-screen flex flex-col bg-paper-dim">
        {/* main nav — 3 zones: logo | links | actions */}
      <nav className="bg-ink text-paper px-6 py-3.5 grid grid-cols-[auto_1fr_auto] items-center border-b border-paper/10">
        {/* left — logo */}
        <Link to="/" className="flex items-center gap-2 justify-self-start">
          <UtensilsCrossed size={20} className="text-mango" />
          <span className="font-display text-xl">QuickBite</span>
        </Link>

        {/* center — nav links */}
        <div className="hidden sm:flex items-center gap-8 justify-self-center">
          {navLinks.map((link) => {
            const isActive = pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm transition-colors ${
                  isActive ? "text-paper" : "text-paper/60 hover:text-paper"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* right — account actions */}
        <div className="flex items-center gap-4 justify-self-end">
          {/* cart icon */}
          <button onClick={openDrawer} className="relative">
            <ShoppingCart size={20} className="text-paper/80 hover:text-paper transition-colors" />
            {totalItems > 0 && (
              <span className="absolute -top-2 -right-2 bg-chili text-paper text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                {totalItems}
              </span>
            )}
          </button>

          {user ? (
            <>
              <div className="text-sm text-right leading-tight hidden sm:block">
                <p className="text-paper">{user.name.split(" ")[0]}</p>
                <p className="text-paper/40 text-xs capitalize">{user.role}</p>
              </div>
              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-sm border border-paper/20 px-3 py-1.5 rounded-md hover:bg-paper/10 transition-colors"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm text-paper/80 hover:text-paper">
                Log in
              </Link>
              <Link
                to="/register"
                className="text-sm bg-chili hover:bg-chili-dark px-4 py-1.5 rounded-md transition-colors"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* mobile links — shown below the main row on small screens */}
        <div className="col-span-3 flex sm:hidden gap-6 pt-3 mt-3 border-t border-paper/10">
          {navLinks.map((link) => {
            const isActive = pathname === link.to;
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm ${isActive ? "text-paper" : "text-paper/60"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-ink text-paper/40 text-xs text-center py-4">
        © 2026 QuickBite.
      </footer>

      <CartDrawer />
    </div>
  );
};

export default MainLayout;