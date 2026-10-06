import { createContext, useContext, useState, useEffect } from "react";
import toast from "react-hot-toast";

const CartContext = createContext();

const STORAGE_KEY = "quickbite_cart";

export const CartProvider = ({ children }) => {
  const [items, setItems] = useState([]);
  const [restaurantId, setRestaurantId] = useState(null);
  const [restaurantName, setRestaurantName] = useState(null);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // NEW
  const [isLoaded, setIsLoaded] = useState(false);

  // Load cart from localStorage
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      try {
        const parsed = JSON.parse(saved);

        setItems(parsed.items || []);
        setRestaurantId(parsed.restaurantId || null);
        setRestaurantName(parsed.restaurantName || null);
      } catch (error) {
        console.error("Failed to load cart:", error);
        localStorage.removeItem(STORAGE_KEY);
      }
    }

    // IMPORTANT
    setIsLoaded(true);
  }, []);

  // Save cart to localStorage
  useEffect(() => {
    // Don't save before the cart has finished loading
    if (!isLoaded) return;

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        items,
        restaurantId,
        restaurantName,
      })
    );
  }, [items, restaurantId, restaurantName, isLoaded]);

  const addItem = (food, fromRestaurantId, fromRestaurantName) => {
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
      const existing = prev.find(
        (i) => i.foodId === food._id
      );

      if (existing) {
        return prev.map((i) =>
          i.foodId === food._id
            ? { ...i, qty: i.qty + 1 }
            : i
        );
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

    setItems((prev) =>
      prev.map((i) =>
        i.foodId === foodId
          ? { ...i, qty }
          : i
      )
    );
  };

  const removeItem = (foodId) => {
    setItems((prev) => {
      const next = prev.filter(
        (i) => i.foodId !== foodId
      );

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

  const totalItems = items.reduce(
    (sum, i) => sum + i.qty,
    0
  );

  const totalPrice = items.reduce(
    (sum, i) => sum + i.qty * i.price,
    0
  );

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

export const useCart = () => {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error(
      "useCart must be used inside CartProvider"
    );
  }

  return context;
};