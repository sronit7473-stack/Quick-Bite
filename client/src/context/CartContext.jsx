import { createContext, useContext, useState, useEffect } from "react";
import toast from "react-hot-toast";

const CartContext = createContext();

const STORAGE_KEY = "quickbite_cart";

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [restaurantId, setRestaurantId] = useState(null);
  const [restaurantName, setRestaurantName] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // load the saved cart once on first mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setItems(parsed.items || []);
        setRestaurantId(parsed.restaurantId || null);
        setRestaurantName(parsed.restaurantName || null);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
  }, []);

  // save whenever the cart changes
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ items, restaurantId, restaurantName }));
  }, [items, restaurantId, restaurantName]);

  const addItem = (food, fromRestaurantId, fromRestaurantName) => {
    // switching restaurants: confirm before wiping the cart
    if (restaurantId && restaurantId !== fromRestaurantId) {
      const confirmSwitch = window.confirm(
        `Your cart has items from ${restaurantName}. Start a new cart for ${fromRestaurantName}?`
      );
      if (!confirmSwitch) return;
      setItems([]);
    }

    setRestaurantId(fromRestaurantId);
    setRestaurantName(fromRestaurantName);

    setItems((prev) => {
      const existing = prev.find((i) => i.foodId === food._id);
      if (existing) {
        return prev.map((i) => (i.foodId === food._id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          foodId: food._id,
          name: food.name,
          price: food.price,
          image: food.image,
          isVeg: food.isVeg,
          qty: 1,
        },
      ];
    });

    toast.success(`${food.name} added to cart`);
  };

  const updateQty = (foodId, qty) => {
    if (qty < 1) return;
    setItems((prev) => prev.map((i) => (i.foodId === foodId ? { ...i, qty } : i)));
  };

  const removeItem = (foodId) => {
    setItems((prev) => {
      const next = prev.filter((i) => i.foodId !== foodId);
      if (next.length === 0) {
        setRestaurantId(null);
        setRestaurantName(null);
      }
      return next;
    });
  };

  const clearCart = () => {
    setItems([]);
    setRestaurantId(null);
    setRestaurantName(null);
  };

  const totalItems = items.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = items.reduce((sum, i) => sum + i.qty * i.price, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        restaurantId,
        restaurantName,
        addItem,
        updateQty,
        removeItem,
        clearCart,
        totalItems,
        totalPrice,
        isDrawerOpen,
        openDrawer: () => setIsDrawerOpen(true),
        closeDrawer: () => setIsDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
