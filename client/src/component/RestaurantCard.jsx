import { Link } from "react-router-dom";
import { Star, Clock, UtensilsCrossed, MapPin } from "lucide-react";

const RestaurantCard = ({ restaurant }) => {
  return (
    <Link
      to={`/restaurants/${restaurant._id}`}
      className="group bg-paper rounded-2xl overflow-hidden border border-ink/10 hover:shadow-xl hover:shadow-ink/10 hover:-translate-y-0.5 transition-all"
    >
      <div className="h-40 bg-gradient-to-br from-chili to-mango relative overflow-hidden">
        {restaurant.image ? (
          <img
            src={restaurant.image}
            alt={restaurant.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <UtensilsCrossed className="text-paper/50" size={36} />
          </div>
        )}
        <span className="absolute bottom-3 left-3 bg-paper/95 text-ink text-[11px] font-medium px-2.5 py-1 rounded-full flex items-center gap-1">
          <Clock size={11} /> 20-30 min
        </span>
        {!restaurant.isOpen && (
          <span className="absolute top-3 right-3 bg-ink text-paper text-xs px-2.5 py-1 rounded-full">Closed</span>
        )}
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <p className="font-display text-lg text-ink leading-tight">{restaurant.name}</p>
          <span className="flex items-center gap-1 text-xs bg-basil/15 text-basil px-2 py-1 rounded-lg shrink-0">
            <Star size={11} className="fill-basil" />
            {restaurant.rating > 0 ? restaurant.rating.toFixed(1) : "New"}
          </span>
        </div>
        {restaurant.cuisine?.length > 0 && (
          <p className="text-ink/55 text-xs mt-1.5 truncate">{restaurant.cuisine.join(" · ")}</p>
        )}
        <p className="text-ink/40 text-xs mt-2 flex items-center gap-1 truncate">
          <MapPin size={11} /> {restaurant.address}
        </p>
      </div>
    </Link>
  );
};

export default RestaurantCard;
