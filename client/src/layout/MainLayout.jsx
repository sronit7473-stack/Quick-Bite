import { Link, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { UtensilsCrossed, LogOut } from "lucide-react";

const navLinks = [
  { to: "/", label: "Home" },
  { to: "/restaurants", label: "Restaurants" },
];

const MainLayout = () => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-paper-dim">

      {/* Main Navigation */}
      <nav className="bg-ink text-paper px-6 py-3.5 grid grid-cols-[auto_1fr_auto] items-center border-b border-paper/10">

        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2 justify-self-start"
        >
          <UtensilsCrossed size={20} className="text-mango" />
          <span className="font-display text-xl">QuickBite</span>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden sm:flex items-center gap-8 justify-self-center">
          {navLinks.map((link) => {
            const isActive = pathname === link.to;

            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm transition-colors ${
                  isActive
                    ? "text-paper"
                    : "text-paper/60 hover:text-paper"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>

        {/* Account Actions */}
        <div className="flex items-center gap-4 justify-self-end">
          {user ? (
            <>
              <div className="text-sm text-right leading-tight hidden sm:block">
                <p className="text-paper">
                  {user.name.split(" ")[0]}
                </p>

                <p className="text-paper/40 text-xs capitalize">
                  {user.role}
                </p>
              </div>

              <button
                onClick={logout}
                className="flex items-center gap-1.5 text-sm border border-paper/20 px-3 py-1.5 rounded-md hover:bg-paper/10 transition-colors"
              >
                <LogOut size={14} />
                <span className="hidden sm:inline">
                  Log out
                </span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="text-sm text-paper/80 hover:text-paper"
              >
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

        {/* Mobile Navigation Links */}
        <div className="col-span-3 flex sm:hidden gap-6 pt-3 mt-3 border-t border-paper/10">
          {navLinks.map((link) => {
            const isActive = pathname === link.to;

            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm ${
                  isActive
                    ? "text-paper"
                    : "text-paper/60"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Page Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-ink text-paper/40 text-xs text-center py-4">
        © 2026 QuickBite.
      </footer>

    </div>
  );
};

export default MainLayout;