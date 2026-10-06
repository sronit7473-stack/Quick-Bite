import { X, Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";

const CartDrawer = () => {
  const {
    items,
    restaurantName,
    updateQty,
    removeItem,
    totalItems,
    totalPrice,
    isDrawerOpen,
    closeDrawer,
  } = useCart();
  const navigate = useNavigate();

  if (!isDrawerOpen) return null;

  const handleCheckout = () => {
    closeDrawer();
    navigate("/checkout");
  };

  return (
    <>
      <div onClick={closeDrawer} className="fixed inset-0 bg-ink/50 z-40" />

      <div className="fixed top-0 right-0 h-full w-full sm:w-96 bg-paper z-50 flex flex-col shadow-2xl">
        <div className="flex items-center justify-between p-5 border-b border-ink/10">
          <div>
            <p className="font-display text-xl">Your cart</p>
            {restaurantName && (
              <p className="text-ink/50 text-xs mt-0.5">from {restaurantName}</p>
            )}
          </div>
          <button onClick={closeDrawer}>
            <X size={20} className="text-ink/50" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {items.length === 0 ? (
            <div className="text-center py-16">
              <ShoppingBag className="mx-auto text-ink/20" size={40} />
              <p className="text-ink/50 mt-3">Your cart is empty</p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => (
                <div key={item.foodId} className="flex gap-3">
                  <div className="w-16 h-16 bg-ink-soft rounded-md shrink-0 overflow-hidden">
                    {item.image && (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{item.name}</p>
                    <p className="text-ink/50 text-xs mt-0.5">Rs. {item.price}</p>

                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => updateQty(item.foodId, item.qty - 1)}
                        className="w-6 h-6 flex items-center justify-center border border-ink/15 rounded"
                      >
                        <Minus size={12} />
                      </button>
                      <span className="text-sm w-5 text-center">{item.qty}</span>
                      <button
                        onClick={() => updateQty(item.foodId, item.qty + 1)}
                        className="w-6 h-6 flex items-center justify-center border border-ink/15 rounded"
                      >
                        <Plus size={12} />
                      </button>

                      <button
                        onClick={() => removeItem(item.foodId)}
                        className="ml-auto text-ink/30 hover:text-chili transition-colors"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <p className="text-sm font-medium text-ink">
                    Rs. {item.price * item.qty}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {items.length > 0 && (
          <div className="p-5 border-t border-ink/10">
            <div className="flex justify-between text-sm text-ink/60 mb-1">
              <span>{totalItems} item{totalItems > 1 ? "s" : ""}</span>
              <span>Rs. {totalPrice}</span>
            </div>
            <div className="flex justify-between font-medium text-ink mb-4">
              <span>Subtotal</span>
              <span>Rs. {totalPrice}</span>
            </div>
            <button
              onClick={handleCheckout}
              className="w-full bg-chili hover:bg-chili-dark text-paper font-medium py-3 rounded-md transition-colors"
            >
              Proceed to checkout
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default CartDrawer;