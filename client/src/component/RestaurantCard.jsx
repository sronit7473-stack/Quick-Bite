import { Link } from "react-router-dom";
import { Star, Clock, UtensilsCrossed } from "lucide-react";

const RestaurantCard = ({ restaurant }) => {
  return (
    <Link
      to={`/restaurants/${restaurant._id}`}
      className="bg-paper rounded-lg overflow-hidden border border-ink/10 hover:border-ink/25 transition-colors group"
    >
      <div className="h-36 bg-linear-to-br from-chili to-mango relative overflow-hidden">
        {restaurant.image ? (
          <img
            src={restaurant.image}
            alt={restaurant.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <UtensilsCrossed className="text-paper/40" size={32} />
          </div>
        )}
        {!restaurant.isOpen && (
          <span className="absolute top-2 right-2 bg-ink text-paper text-xs px-2 py-1 rounded-full">
            Closed
          </span>
        )}
      </div>

      <div className="p-4">
        <p className="font-display text-lg text-ink truncate">{restaurant.name}</p>

        {restaurant.cuisine?.length > 0 && (
          <p className="text-ink/50 text-xs mt-1 truncate">
            {restaurant.cuisine.join(" · ")}
          </p>
        )}

        <div className="flex items-center gap-3 mt-3 text-xs text-ink/60">
          <span className="flex items-center gap-1">
            <Star size={13} className="text-mango fill-mango" />
            {restaurant.rating > 0 ? restaurant.rating.toFixed(1) : "New"}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={13} />
            20-30 min
          </span>
        </div>
      </div>
    </Link>
  );
};

export default RestaurantCard;