import { Link } from "react-router-dom";
import { Star, Clock, UtensilsCrossed } from "lucide-react";

// Compact list-style card used inside the ordering app
const RestaurantRow = ({ restaurant: r }) => (
  <Link
    to={`/restaurants/${r._id}`}
    className="group flex gap-4 bg-paper rounded-2xl border border-ink/10 p-3 hover:border-chili/40 hover:shadow-lg hover:shadow-ink/5 transition-all"
  >
    <div className="w-28 h-28 rounded-xl overflow-hidden bg-gradient-to-br from-chili to-mango shrink-0 flex items-center justify-center">
      {r.image ? (
        <img src={r.image} alt={r.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
      ) : (
        <UtensilsCrossed className="text-paper/60" size={28} />
      )}
    </div>
    <div className="min-w-0 flex-1 py-1">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-ink truncate">{r.name}</p>
        <span className="flex items-center gap-1 text-xs bg-mango/20 text-ink px-2 py-0.5 rounded-md shrink-0">
          <Star size={11} className="text-mango fill-mango" /> {r.rating > 0 ? r.rating.toFixed(1) : "New"}
        </span>
      </div>
      <p className="text-xs text-ink/55 mt-1 truncate">{(r.cuisine || []).join(" · ")}</p>
      <p className="text-xs text-ink/40 mt-1 truncate">{r.address}</p>
      <div className="flex items-center gap-3 mt-3 text-[11px] text-ink/60">
        <span className="flex items-center gap-1"><Clock size={11} /> 20-30 min</span>
        <span className={r.isOpen ? "text-basil" : "text-ink/40"}>{r.isOpen ? "Open" : "Closed"}</span>
      </div>
    </div>
  </Link>
);

export default RestaurantRow;