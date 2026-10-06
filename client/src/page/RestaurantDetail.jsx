import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Star, MapPin, Search } from "lucide-react";
import api from "../service/api.js";
import FoodCard from "../component/FoodCard.jsx";
import toast from "react-hot-toast";

const RestaurantDetail = () => {
  const { id } = useParams();
  const [restaurant, setRestaurant] = useState(null);
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const fetchRestaurant = async () => {
      try {
        const res = await api.get(`/restaurants/${id}`);
        setRestaurant(res.data.restaurant);
      } catch {
        toast.error("Restaurant not found");
      }
    };
    fetchRestaurant();
  }, [id]);

  useEffect(() => {
    const fetchFoods = async () => {
      setLoading(true);
      try {
        const params = { restaurant: id };
        if (category) params.category = category;
        if (search) params.search = search;

        const res = await api.get("/foods", { params });
        setFoods(res.data.foods);
      } catch {
        toast.error("Couldn't load menu");
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchFoods, 300);
    return () => clearTimeout(timer);
  }, [id, category, search]);

  // build category list from the foods we already fetched — no extra API call needed
  const categories = [...new Set(foods.map((f) => f.category))];

  const handleAddToCart = () => {
    // cart isn't built until Day 4 — placeholder so the button isn't misleading
    toast("Cart coming in the next milestone!", { icon: "🛒" });
  };

  if (!restaurant) {
    return <div className="text-center py-20 text-ink/50">Loading restaurant...</div>;
  }

  return (
    <div>
      {/* header banner */}
      <div className="bg-ink text-paper">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <Link to="/restaurants" className="flex items-center gap-1.5 text-paper/60 text-sm hover:text-paper">
            <ArrowLeft size={14} />
            Back to restaurants
          </Link>
          <h1 className="font-display text-3xl mt-3">{restaurant.name}</h1>
          {restaurant.cuisine?.length > 0 && (
            <p className="text-paper/50 text-sm mt-1">{restaurant.cuisine.join(" · ")}</p>
          )}
          <div className="flex items-center gap-4 mt-3 text-sm text-paper/70">
            <span className="flex items-center gap-1">
              <Star size={14} className="text-mango fill-mango" />
              {restaurant.rating > 0 ? restaurant.rating.toFixed(1) : "New"}
            </span>
            <span className="flex items-center gap-1">
              <MapPin size={14} />
              {restaurant.address}
            </span>
          </div>
        </div>
      </div>

      {/* menu */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="flex items-center border border-ink/15 rounded-md px-3 bg-paper flex-1">
            <Search size={16} className="text-ink/40" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search this menu..."
              className="w-full bg-transparent py-2.5 px-2 outline-none text-sm"
            />
          </div>

          {categories.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                onClick={() => setCategory("")}
                className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
                  category === "" ? "bg-ink text-paper" : "border border-ink/15 text-ink/60"
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`text-xs px-3 py-1.5 rounded-full whitespace-nowrap transition-colors ${
                    category === c ? "bg-ink text-paper" : "border border-ink/15 text-ink/60"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
        </div>

        {loading ? (
          <p className="text-ink/50 text-sm">Loading menu...</p>
        ) : foods.length === 0 ? (
          <p className="text-ink/50 text-center py-16">No dishes found.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {foods.map((food) => (
              <FoodCard key={food._id} food={food} onAdd={handleAddToCart} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RestaurantDetail;