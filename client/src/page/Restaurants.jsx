import { useState, useEffect } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import api from "../service/api.js";
import RestaurantCard from "../component/RestaurantCard.jsx";
import toast from "react-hot-toast";

const CUISINE_FILTERS = ["Italian", "Fast Food", "Indian", "Chinese", "Desserts"];

const Restaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [cuisine, setCuisine] = useState("");

  useEffect(() => {
    const fetchRestaurants = async () => {
      setLoading(true);
      try {
        const params = {};
        if (search) params.search = search;
        if (cuisine) params.cuisine = cuisine;

        const res = await api.get("/restaurants", { params });
        setRestaurants(res.data.restaurants);
      } catch (err) {
        toast.error("Couldn't load restaurants");
      } finally {
        setLoading(false);
      }
    };

    // debounce so we don't fire a request on every keystroke
    const timer = setTimeout(fetchRestaurants, 350);
    return () => clearTimeout(timer);
  }, [search, cuisine]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl text-ink">Restaurants near you</h1>
      <p className="text-ink/60 mt-1">Order from {restaurants.length || "your favorite"} local kitchens</p>

      {/* search + filters */}
      <div className="mt-6 flex flex-col sm:flex-row gap-3">
        <div className="flex items-center border border-ink/15 rounded-md px-3 bg-paper flex-1">
          <Search size={16} className="text-ink/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search restaurants..."
            className="w-full bg-transparent py-2.5 px-2 outline-none text-sm"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <SlidersHorizontal size={15} className="text-ink/40 shrink-0" />
          <button
            onClick={() => setCuisine("")}
            className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
              cuisine === "" ? "bg-ink text-paper" : "border border-ink/15 text-ink/60"
            }`}
          >
            All
          </button>
          {CUISINE_FILTERS.map((c) => (
            <button
              key={c}
              onClick={() => setCuisine(c)}
              className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
                cuisine === c ? "bg-ink text-paper" : "border border-ink/15 text-ink/60"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* results */}
      <div className="mt-8">
        {loading ? (
          <p className="text-ink/50 text-sm">Loading restaurants...</p>
        ) : restaurants.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-ink/60">No restaurants match your search.</p>
            <p className="text-ink/40 text-sm mt-1">Try a different search term or filter.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-5">
            {restaurants.map((r) => (
              <RestaurantCard key={r._id} restaurant={r} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Restaurants;