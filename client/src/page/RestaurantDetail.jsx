import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Star, MapPin, Search } from "lucide-react";
import api from "../service/api.js";
import FoodCard from "../component/FoodCard.jsx";
import { useCart } from "../context/CartContext.jsx";
import toast from "react-hot-toast";

const RestaurantDetail = () => {
  const { id } = useParams();
  const { addItem } = useCart();
  const [restaurant, setRestaurant] = useState(null);
  const [foods, setFoods] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [restaurantRes, reviewsRes] = await Promise.all([
          api.get(`/restaurants/${id}`),
          api.get("/reviews", { params: { restaurant: id } }),
        ]);
        setRestaurant(restaurantRes.data.restaurant);
        setReviews(reviewsRes.data.reviews);
      } catch {
        toast.error("Restaurant not found");
      }
    };
    load();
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

  const categories = [...new Set(foods.map((f) => f.category))];

  const handleAddToCart = (food) => {
    addItem(food, restaurant._id, restaurant.name);
  };

  if (!restaurant) {
    return <div className="text-center py-20 text-ink/50">Loading restaurant...</div>;
  }

  return (
    <div>
      <div className="bg-ink text-paper">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <Link
            to="/restaurants"
            className="flex items-center gap-1.5 text-paper/60 text-sm hover:text-paper"
          >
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
              {restaurant.rating > 0
                ? `${restaurant.rating.toFixed(1)} (${restaurant.numReviews || 0})`
                : "New"}
            </span>
            <span className="flex items-center gap-1">
              <MapPin size={14} />
              {restaurant.address}
            </span>
          </div>
        </div>
      </div>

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

        <h2 className="font-display text-2xl text-ink mt-12">Reviews</h2>
        {reviews.length === 0 ? (
          <p className="text-ink/50 text-sm mt-2">No reviews yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {reviews.map((r) => (
              <div key={r._id} className="bg-paper border border-ink/10 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <p className="text-sm font-medium text-ink">{r.customer?.name || "Customer"}</p>
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={14}
                        className={n <= r.rating ? "text-mango fill-mango" : "text-ink/20"}
                      />
                    ))}
                  </div>
                </div>
                {r.comment && <p className="text-sm text-ink/70 mt-2">{r.comment}</p>}
                <p className="text-xs text-ink/40 mt-2">
                  {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RestaurantDetail;
