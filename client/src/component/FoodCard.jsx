import { Leaf, Circle } from "lucide-react";

const FoodCard = ({ food, onAdd }) => {
  return (
    <div className="bg-paper rounded-lg border border-ink/10 overflow-hidden flex">
      <div className="w-24 h-24 bg-ink-soft shrink-0">
        {food.image ? (
          <img src={food.image} alt={food.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-paper/30 text-xs">
            No image
          </div>
        )}
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between">
        <div>
          <div className="flex items-start gap-2">
            {food.isVeg ? (
              <Leaf size={14} className="text-basil mt-0.5 shrink-0" />
            ) : (
              <Circle size={14} className="text-chili mt-0.5 shrink-0 fill-chili" />
            )}
            <p className="font-medium text-ink text-sm leading-tight">{food.name}</p>
          </div>
          {food.description && (
            <p className="text-ink/50 text-xs mt-1 line-clamp-2">{food.description}</p>
          )}
        </div>

        <div className="flex items-center justify-between mt-2">
          <span className="font-display text-ink">Rs. {food.price}</span>
          <button
            onClick={() => onAdd?.(food)}
            className="text-xs bg-chili hover:bg-chili-dark text-paper px-3 py-1.5 rounded-md transition-colors"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
};

export default FoodCard;
