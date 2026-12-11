import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Bike, ChevronRight } from "lucide-react";
import api from "../service/api.js";
import { useSocketEvent } from "../hook/useSocketEvent.js";

const stages = ["placed", "accepted", "preparing", "ready", "pickedUp", "delivered"];
const copy = {
  placed: "Waiting for the restaurant to confirm",
  accepted: "Restaurant accepted your order",
  preparing: "Your food is being prepared",
  ready: "Ready. A rider is on the way to pick it up",
  pickedUp: "Your rider is on the way to you",
};

// Shows the customer's in-progress orders at the top of the app home
const ActiveOrderBanner = () => {
  const [orders, setOrders] = useState([]);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/orders/my");
      setOrders(res.data.orders.filter((o) => copy[o.status]));
    } catch {
      /* banner is optional */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);
  useSocketEvent("notification", () => load());

  if (!orders.length) return null;

  return (
    <div className="space-y-3">
      {orders.map((o) => {
        const idx = stages.indexOf(o.status);
        return (
          <Link
            key={o._id}
            to={`/orders/${o._id}/track`}
            className="block bg-ink text-paper rounded-2xl p-5 hover:bg-ink-soft transition-colors"
          >
            <div className="flex items-center gap-4">
              <span className="w-11 h-11 rounded-xl bg-chili flex items-center justify-center shrink-0">
                <Bike size={20} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-paper/50 truncate">Order from {o.restaurant?.name}</p>
                <p className="font-medium truncate">{copy[o.status]}</p>
              </div>
              <span className="hidden sm:flex items-center gap-1 text-sm text-mango shrink-0">
                Track live <ChevronRight size={16} />
              </span>
            </div>
            <div className="mt-4 flex gap-1.5">
              {stages.slice(0, 5).map((s, i) => (
                <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= idx ? "bg-mango" : "bg-paper/15"}`} />
              ))}
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default ActiveOrderBanner;