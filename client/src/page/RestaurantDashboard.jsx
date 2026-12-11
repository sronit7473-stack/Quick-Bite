import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  Wallet,
  ShoppingBag,
  Receipt,
  BellRing,
  Store,
  Clock,
  ArrowRight,
  Trophy,
} from "lucide-react";
import api from "../service/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocketEvent } from "../hook/useSocketEvent.js";
import PageLoader from "../component/PageLoader.jsx";
import toast from "react-hot-toast";

const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;
const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" });

const Stat = ({ icon: Icon, label, value, hint, dark }) => (
  <div className={`rounded-2xl p-5 ${dark ? "bg-ink text-paper" : "bg-paper border border-ink/10"}`}>
    <div className="flex items-center justify-between">
      <p className={`text-xs ${dark ? "text-paper/60" : "text-ink/50"}`}>{label}</p>
      <Icon size={16} className={dark ? "text-mango" : "text-chili"} />
    </div>
    <p className={`font-display text-3xl mt-3 ${dark ? "" : "text-ink"}`}>{value}</p>
    {hint && <p className={`text-xs mt-1 ${dark ? "text-paper/50" : "text-ink/40"}`}>{hint}</p>}
  </div>
);

const RestaurantDashboard = () => {
  const { user } = useAuth();
  const [restaurant, setRestaurant] = useState(undefined); // undefined = loading, null = none
  const [stats, setStats] = useState(null);
  const [incoming, setIncoming] = useState([]);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    try {
      const prof = await api.get("/restaurants/my/profile");
      setRestaurant(prof.data.restaurant);
    } catch (err) {
      if (err.response?.status === 404) {
        setRestaurant(null);
        return;
      }
      toast.error("Couldn't load your restaurant");
      return;
    }
    try {
      const [statsRes, ordersRes] = await Promise.all([
        api.get("/orders/restaurant/stats"),
        api.get("/orders/restaurant", { params: { status: "placed" } }),
      ]);
      setStats(statsRes.data);
      setIncoming(ordersRes.data.orders);
    } catch {
      /* the cards just stay empty */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useSocketEvent("notification", () => load());

  const toggleOpen = async () => {
    setToggling(true);
    try {
      const res = await api.put(`/restaurants/${restaurant._id}`, { isOpen: !restaurant.isOpen });
      setRestaurant(res.data.restaurant);
      toast.success(res.data.restaurant.isOpen ? "You're open for orders" : "Marked as closed");
    } catch {
      toast.error("Couldn't update status");
    } finally {
      setToggling(false);
    }
  };

  const quickAction = async (orderId, status) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status });
      toast.success(status === "accepted" ? "Order accepted" : "Order rejected");
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update order");
    }
  };

  if (restaurant === undefined) return <PageLoader />;

  if (restaurant === null) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <span className="w-16 h-16 rounded-2xl bg-chili/10 text-chili inline-flex items-center justify-center">
          <Store size={30} />
        </span>
        <h1 className="font-display text-3xl text-ink mt-5">Welcome, {user.name.split(" ")[0]}!</h1>
        <p className="text-ink/60 mt-2">
          Set up your restaurant profile to start receiving orders. It takes about two minutes.
        </p>
        <Link
          to="/restaurant/profile"
          className="inline-flex items-center gap-2 mt-6 bg-chili hover:bg-chili-dark text-paper px-6 py-3 rounded-full text-sm"
        >
          Create restaurant profile <ArrowRight size={15} />
        </Link>
      </div>
    );
  }

  const maxOrders = Math.max(1, ...(stats?.daily || []).map((d) => d.orders));

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-ink/50">Welcome back</p>
          <h1 className="font-display text-3xl text-ink">{restaurant.name}</h1>
        </div>
        <button
          onClick={toggleOpen}
          disabled={toggling || !restaurant.isApproved}
          className={`flex items-center gap-3 rounded-full pl-4 pr-2 py-2 text-sm border transition-colors disabled:opacity-50 ${
            restaurant.isOpen ? "bg-basil/10 border-basil/40 text-basil" : "bg-paper border-ink/15 text-ink/60"
          }`}
        >
          {restaurant.isOpen ? "Open for orders" : "Closed"}
          <span className={`w-10 h-6 rounded-full p-0.5 transition-colors ${restaurant.isOpen ? "bg-basil" : "bg-ink/20"}`}>
            <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${restaurant.isOpen ? "translate-x-4" : ""}`} />
          </span>
        </button>
      </div>

      {!restaurant.isApproved && (
        <div className="mt-5 flex items-start gap-3 bg-mango/15 border border-mango/40 rounded-xl p-4 text-sm text-ink">
          <Clock size={18} className="text-mango mt-0.5 shrink-0" />
          <p>
            <span className="font-medium">Waiting for approval.</span> Customers can't see your restaurant until an admin
            approves it. Meanwhile you can finish your menu.
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <Stat dark icon={Wallet} label="Revenue today" value={money(stats?.todayRevenue)} hint="From delivered orders" />
        <Stat icon={BellRing} label="Waiting for you" value={stats?.pendingCount ?? 0} hint="New orders to accept" />
        <Stat icon={ShoppingBag} label="In progress" value={stats?.activeCount ?? 0} hint="Preparing or on the way" />
        <Stat icon={Receipt} label="Avg order value" value={money(stats?.avgOrderValue)} hint={`${stats?.deliveredCount ?? 0} delivered in total`} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 bg-paper border border-ink/10 rounded-2xl p-6">
          <div className="flex items-center justify-between">
            <p className="font-medium text-ink">Orders, last 7 days</p>
            <p className="text-xs text-ink/50">Total revenue {money(stats?.totalRevenue)}</p>
          </div>
          <div className="flex items-end gap-3 h-44 mt-6">
            {(stats?.daily || []).map((d, i, arr) => (
              <div key={d.date} className="flex-1 h-full flex flex-col items-center justify-end group">
                <span className="text-[11px] text-ink/60 mb-1">{d.orders}</span>
                <div
                  className={`w-full rounded-t-md transition-all ${i === arr.length - 1 ? "bg-chili" : "bg-chili/30 group-hover:bg-chili/60"}`}
                  style={{ height: `${(d.orders / maxOrders) * 100}%`, minHeight: d.orders ? 6 : 3 }}
                  title={`${money(d.revenue)} delivered`}
                />
                <span className="text-[11px] text-ink/40 mt-2">{dayLabel(d.date)}</span>
              </div>
            ))}
            {!stats && <p className="text-sm text-ink/40">No data yet</p>}
          </div>
        </div>

        <div className="bg-paper border border-ink/10 rounded-2xl p-6">
          <p className="font-medium text-ink flex items-center gap-2">
            <Trophy size={16} className="text-mango" /> Best sellers
          </p>
          {stats?.topItems?.length ? (
            <ol className="mt-4 space-y-3">
              {stats.topItems.map((t, i) => (
                <li key={t.name} className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-paper-dim text-xs flex items-center justify-center text-ink/60">{i + 1}</span>
                  <span className="flex-1 text-sm text-ink truncate">{t.name}</span>
                  <span className="text-xs text-ink/50">{t.qty} sold</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-ink/40 mt-4">Your best-selling dishes will show up after your first deliveries.</p>
          )}
        </div>
      </div>

      <div className="bg-paper border border-ink/10 rounded-2xl p-6 mt-6">
        <div className="flex items-center justify-between">
          <p className="font-medium text-ink">New orders</p>
          <Link to="/restaurant/orders" className="text-sm text-chili flex items-center gap-1">
            Open order board <ArrowRight size={14} />
          </Link>
        </div>
        {incoming.length === 0 ? (
          <p className="text-sm text-ink/40 mt-4">No new orders right now. You'll hear a notification when one arrives.</p>
        ) : (
          <div className="mt-4 divide-y divide-ink/10">
            {incoming.slice(0, 5).map((o) => (
              <div key={o._id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink">
                    {o.customer?.name} · {money(o.totalPrice)}
                  </p>
                  <p className="text-xs text-ink/50 truncate">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => quickAction(o._id, "rejected")} className="text-xs border border-ink/15 px-3 py-1.5 rounded-lg hover:border-chili hover:text-chili">
                    Reject
                  </button>
                  <button onClick={() => quickAction(o._id, "accepted")} className="text-xs bg-basil hover:bg-basil/90 text-paper px-4 py-1.5 rounded-lg">
                    Accept
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default RestaurantDashboard;
