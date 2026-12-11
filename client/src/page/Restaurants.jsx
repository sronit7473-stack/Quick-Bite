import { useState, useEffect, useMemo } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search, SearchX, Star, X, MapPin, History } from "lucide-react";
import api from "../service/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import RestaurantRow from "../component/RestaurantRow.jsx";
import ActiveOrderBanner from "../component/ActiveOrderBanner.jsx";
import toast from "react-hot-toast";

const rail = [
  { emoji: "🔥", label: "All", cuisine: "" },
  { emoji: "🥟", label: "Momo", cuisine: "Momo" },
  { emoji: "🍕", label: "Pizza", cuisine: "Pizza" },
  { emoji: "🍔", label: "Burgers", cuisine: "Burgers" },
  { emoji: "☕", label: "Coffee", cuisine: "Coffee" },
  { emoji: "🍛", label: "Thakali", cuisine: "Thakali" },
  { emoji: "🍢", label: "Sekuwa", cuisine: "Sekuwa" },
  { emoji: "🍰", label: "Desserts", cuisine: "Desserts" },
  { emoji: "🍝", label: "Pasta", cuisine: "Pasta" },
];

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

const SkeletonRow = () => (
  <div className="flex gap-4 bg-paper rounded-2xl border border-ink/10 p-3 animate-pulse">
    <div className="w-28 h-28 rounded-xl bg-ink/10" />
    <div className="flex-1 space-y-2 py-2">
      <div className="h-4 bg-ink/10 rounded w-2/3" />
      <div className="h-3 bg-ink/10 rounded w-1/2" />
    </div>
  </div>
);

// The customer's home inside the ordering app
const Restaurants = () => {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const cuisine = params.get("cuisine") || "";
  const [all, setAll] = useState([]);
  const [past, setPast] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState("rating");
  const [topOnly, setTopOnly] = useState(false);

  useEffect(() => {
    api
      .get("/restaurants")
      .then((res) => setAll(res.data.restaurants || []))
      .catch(() => toast.error("Couldn't load restaurants"))
      .finally(() => setLoading(false));
  }, []);

  // "order again": restaurants from past delivered orders
  useEffect(() => {
    if (user?.role !== "customer") return;
    api
      .get("/orders/my")
      .then((res) => {
        const seen = new Map();
        res.data.orders
          .filter((o) => o.status === "delivered" && o.restaurant)
          .forEach((o) => !seen.has(o.restaurant._id) && seen.set(o.restaurant._id, o.restaurant));
        setPast([...seen.values()].slice(0, 6));
      })
      .catch(() => {});
  }, [user]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  const list = useMemo(() => {
    let items = all.filter((r) => {
      const hay = `${r.name} ${(r.cuisine || []).join(" ")} ${r.address}`.toLowerCase();
      return (!q || hay.includes(q.toLowerCase())) && (!cuisine || (r.cuisine || []).includes(cuisine)) && (!topOnly || r.rating >= 4);
    });
    if (sort === "rating") items = [...items].sort((a, b) => b.rating - a.rating);
    if (sort === "name") items = [...items].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "new") items = [...items].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return items;
  }, [all, q, cuisine, sort, topOnly]);

  const filtering = q || cuisine || topOnly;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6">
      {/* greeting */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink/50 flex items-center gap-1.5">
            <MapPin size={13} className="text-chili" /> Delivering in Itahari
          </p>
          <h1 className="font-display text-3xl sm:text-4xl text-ink mt-1">
            {user ? `${greeting()}, ${user.name.split(" ")[0]}` : "What would you like to eat?"}
          </h1>
        </div>
        {!user && (
          <Link to="/login" className="text-sm bg-ink text-paper px-5 py-2 rounded-full">Log in to order</Link>
        )}
      </div>

      {user?.role === "customer" && (
        <div className="mt-5">
          <ActiveOrderBanner />
        </div>
      )}

      {/* search result header */}
      {q && (
        <div className="mt-5 flex items-center gap-2 text-sm">
          <span className="text-ink/60">Results for</span>
          <span className="inline-flex items-center gap-1.5 bg-paper border border-ink/15 rounded-full pl-3 pr-1.5 py-1">
            "{q}"
            <button onClick={() => setParam("q", "")} aria-label="Clear search" className="p-0.5 rounded-full hover:bg-paper-dim">
              <X size={13} />
            </button>
          </span>
        </div>
      )}

      {/* category rail */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar mt-6 pb-1">
        {rail.map((c) => {
          const active = cuisine === c.cuisine;
          return (
            <button
              key={c.label}
              onClick={() => setParam("cuisine", c.cuisine)}
              className="shrink-0 flex flex-col items-center gap-1.5 w-[68px]"
            >
              <span
                className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl transition-all ${
                  active ? "bg-chili shadow-lg shadow-chili/30 scale-105" : "bg-paper border border-ink/10 hover:border-ink/30"
                }`}
              >
                {c.emoji}
              </span>
              <span className={`text-xs ${active ? "text-chili font-medium" : "text-ink/60"}`}>{c.label}</span>
            </button>
          );
        })}
      </div>

      {/* order again */}
      {past.length > 0 && !filtering && (
        <section className="mt-8">
          <h2 className="font-medium text-ink flex items-center gap-2"><History size={16} className="text-chili" /> Order again</h2>
          <div className="flex gap-3 overflow-x-auto no-scrollbar mt-3 pb-1">
            {past.map((r) => (
              <Link
                key={r._id}
                to={`/restaurants/${r._id}`}
                className="shrink-0 w-44 bg-paper border border-ink/10 rounded-2xl p-3 hover:border-chili/40 transition-colors"
              >
                <div className="h-20 rounded-lg bg-gradient-to-br from-chili to-mango overflow-hidden">
                  {r.image && <img src={r.image} alt="" className="w-full h-full object-cover" />}
                </div>
                <p className="text-sm font-medium text-ink mt-2 truncate">{r.name}</p>
                <p className="text-[11px] text-ink/45">Reorder favourites</p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* list header + filters */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-medium text-ink">
          {loading ? "Finding places..." : `${list.length} place${list.length === 1 ? "" : "s"}${cuisine ? ` serving ${cuisine}` : " near you"}`}
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTopOnly((v) => !v)}
            className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full border transition-colors ${
              topOnly ? "bg-mango/20 border-mango text-ink" : "bg-paper border-ink/15 text-ink/70"
            }`}
          >
            <Star size={12} className="text-mango fill-mango" /> 4.0+
          </button>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="text-xs bg-paper border border-ink/15 rounded-full px-3 py-1.5 outline-none">
            <option value="rating">Top rated</option>
            <option value="new">Newest</option>
            <option value="name">A to Z</option>
          </select>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-4">
        {loading ? Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />) : list.map((r) => <RestaurantRow key={r._id} restaurant={r} />)}
      </div>

      {!loading && list.length === 0 && (
        <div className="text-center py-20">
          <SearchX className="mx-auto text-ink/20" size={44} />
          <p className="text-ink mt-4 font-medium">Nothing matches your search</p>
          <p className="text-ink/50 text-sm mt-1">Try another word or clear the filters.</p>
          <button
            onClick={() => { setParams({}, { replace: true }); setTopOnly(false); }}
            className="mt-5 text-sm bg-chili hover:bg-chili-dark text-paper px-5 py-2 rounded-full"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
};

export default Restaurants;