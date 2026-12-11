import { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Menu, X, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import Logo from "../component/Logo.jsx";

const links = [
  { href: "#how", label: "How it works" },
  { href: "#popular", label: "Popular" },
  { href: "#partners", label: "For restaurants" },
  { href: "#riders", label: "For riders" },
  { href: "#faq", label: "FAQ" },
];

const homeFor = (role) =>
  ({ restaurant: "/restaurant/dashboard", rider: "/rider/dashboard", admin: "/admin/dashboard" }[role] || "/restaurants");

// Marketing shell: landing page navigation + footer
const PublicLayout = () => {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-paper">
      <header
        className={`sticky top-0 z-40 transition-all ${
          scrolled ? "bg-paper/90 backdrop-blur border-b border-ink/10" : "bg-transparent"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Logo />

          <nav className="hidden lg:flex items-center gap-7">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="text-sm text-ink/70 hover:text-ink transition-colors">
                {l.label}
              </a>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <Link
                to={homeFor(user.role)}
                className="flex items-center gap-1.5 bg-ink hover:bg-ink-soft text-paper text-sm px-4 py-2 rounded-full transition-colors"
              >
                {user.role === "customer" ? "Order now" : "Open dashboard"} <ArrowRight size={14} />
              </Link>
            ) : (
              <>
                <Link to="/login" className="text-sm text-ink/70 hover:text-ink px-3 py-2">
                  Log in
                </Link>
                <Link
                  to="/register"
                  className="bg-chili hover:bg-chili-dark text-paper text-sm px-5 py-2 rounded-full transition-colors"
                >
                  Get started
                </Link>
              </>
            )}
          </div>

          <button className="lg:hidden p-2 -mr-2" onClick={() => setOpen((o) => !o)} aria-label="Menu">
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>

        {open && (
          <div className="lg:hidden bg-paper border-t border-ink/10 px-4 pb-5 pt-2">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="block py-3 text-ink/80 border-b border-ink/5"
              >
                {l.label}
              </a>
            ))}
            <div className="flex gap-3 mt-4">
              {user ? (
                <Link to={homeFor(user.role)} className="flex-1 text-center bg-ink text-paper py-2.5 rounded-full text-sm">
                  Open app
                </Link>
              ) : (
                <>
                  <Link to="/login" className="flex-1 text-center border border-ink/20 py-2.5 rounded-full text-sm">
                    Log in
                  </Link>
                  <Link to="/register" className="flex-1 text-center bg-chili text-paper py-2.5 rounded-full text-sm">
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-ink text-paper/70">
        <div className="max-w-6xl mx-auto px-4 py-12 grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo dark />
            <p className="text-sm mt-4 max-w-sm text-paper/50">
              Local food, delivered fast, with a live map so you always know where your order is.
            </p>
          </div>
          <div>
            <p className="text-paper text-sm font-medium">Explore</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/restaurants" className="hover:text-paper">Browse restaurants</Link></li>
              <li><Link to="/login" className="hover:text-paper">Log in</Link></li>
              <li><Link to="/register" className="hover:text-paper">Create account</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-paper text-sm font-medium">Partner with us</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/register?role=restaurant" className="hover:text-paper">List your restaurant</Link></li>
              <li><Link to="/register?role=rider" className="hover:text-paper">Become a rider</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-paper/10 text-xs text-paper/40 text-center py-5">
          © {new Date().getFullYear()} QuickBite. Made in Nepal.
        </div>
      </footer>
    </div>
  );
};

export default PublicLayout;
