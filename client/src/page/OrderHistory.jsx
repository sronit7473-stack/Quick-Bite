import { useState, useEffect, useCallback, useMemo } from "react";
import { Link } from "react-router-dom";
import { Package, Star, MapPinned, ReceiptText, Wallet, PiggyBank, Activity, Check } from "lucide-react";
import api from "../service/api.js";
import { useSocketEvent } from "../hook/useSocketEvent.js";
import Photo from "../component/Photo.jsx";
import PageHeader from "../component/PageHeader.jsx";
import StatTile from "../component/StatTile.jsx";
import { restaurantPhoto } from "../util/photo.js";
import toast from "react-hot-toast";

const pill = {
  placed: "bg-mango/25 text-ink",
  accepted: "bg-basil/15 text-basil",
  preparing: "bg-basil/15 text-basil",
  ready: "bg-basil/15 text-basil",
  pickedUp: "bg-chili/12 text-chili",
  delivered: "bg-ink/10 text-ink/75",
  rejected: "bg-chili/12 text-chili",
  cancelled: "bg-ink/10 text-ink/75",
};

const statusLabels = {
  placed: "Order placed",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Ready for pickup",
  pickedUp: "On the way",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const steps = [
  ["placed", "Placed"],
  ["accepted", "Accepted"],
  ["preparing", "Cooking"],
  ["pickedUp", "On the way"],
  ["delivered", "Delivered"],
];
// "ready" sits between cooking and on-the-way
const stepIndex = (s) => (s === "ready" ? 2 : steps.findIndex(([k]) => k === s));

const trackable = ["placed", "accepted", "preparing", "ready", "pickedUp"];
const active = trackable;
const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;

const Stepper = ({ status }) => {
  const idx = stepIndex(status);
  return (
    <ol className="grid grid-cols-5 gap-1 mt-4">
      {steps.map(([k, label], i) => (
        <li key={k} className="text-center">
          <div className="flex items-center">
            <span className={`h-0.5 flex-1 ${i === 0 ? "opacity-0" : i <= idx ? "bg-chili" : ""}`} style={i > idx ? { background: "rgb(20 17 15 / .15)" } : undefined} />
            <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${i <= idx ? "bg-chili text-paper" : "border-2 border-ink/25 bg-paper"}`}>
              {i <= idx && <Check size={11} />}
            </span>
            <span className={`h-0.5 flex-1 ${i === steps.length - 1 ? "opacity-0" : i < idx ? "bg-chili" : ""}`} style={i >= idx ? { background: "rgb(20 17 15 / .15)" } : undefined} />
          </div>
          <p className={`font-mono text-[10px] mt-1.5 ${i <= idx ? "text-ink" : "text-ink/50"}`}>{label}</p>
        </li>
      ))}
    </ol>
  );
};

const filters = [
  ["all", "All"],
  ["active", "In progress"],
  ["delivered", "Delivered"],
  ["closed", "Cancelled"],
];

const OrderHistory = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [reviewingId, setReviewingId] = useState(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get("/orders/my");
      setOrders(res.data.orders);
    } catch {
      toast.error("Couldn't load your orders");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // status changes arrive as notifications, so refresh the list
  useSocketEvent("notification", () => fetchOrders());

  const openReview = (orderId) => {
    setReviewingId(orderId);
    setRating(5);
    setComment("");
  };

  const submitReview = async (orderId) => {
    setSubmitting(true);
    try {
      await api.post("/reviews", { orderId, rating, comment });
      toast.success("Thanks for your review!");
      setReviewingId(null);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || "Couldn't save review");
    } finally {
      setSubmitting(false);
    }
  };

  const stats = useMemo(() => {
    const done = orders.filter((o) => o.status === "delivered");
    return {
      total: orders.length,
      active: orders.filter((o) => active.includes(o.status)).length,
      spent: done.reduce((s, o) => s + (o.totalPrice || 0), 0),
      saved: orders.reduce((s, o) => s + (o.discount || 0), 0),
    };
  }, [orders]);

  const shown = orders.filter((o) =>
    filter === "all" ? true : filter === "active" ? active.includes(o.status) : filter === "delivered" ? o.status === "delivered" : ["rejected", "cancelled"].includes(o.status)
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <PageHeader eyebrow="Account / Orders" title="Your orders" subtitle="Track what's on the way and look back at everything you've ordered." />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        <StatTile tone={stats.active ? "dark" : "light"} icon={Activity} label="In progress" value={stats.active} hint={stats.active ? "Tap Track on an order" : "Nothing on the way"} />
        <StatTile icon={ReceiptText} label="Total orders" value={stats.total} />
        <StatTile icon={Wallet} label="Spent" value={money(stats.spent)} hint="Delivered orders" />
        <StatTile icon={PiggyBank} label="Saved" value={money(stats.saved)} hint="With coupons" accent="text-basil" />
      </div>

      <div className="flex gap-2 mt-6 overflow-x-auto no-scrollbar">
        {filters.map(([k, label]) => (
          <button
            key={k}
            onClick={() => setFilter(k)}
            className={`text-sm px-4 py-1.5 rounded-full whitespace-nowrap transition-colors ${filter === k ? "bg-ink text-paper" : "bg-paper border border-ink/20 text-ink/75"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {loading ? (
          <p className="text-ink/60 text-sm">Loading orders...</p>
        ) : shown.length === 0 ? (
          <div className="text-center py-16 bg-paper border border-ink/10 rounded-2xl">
            <Package className="mx-auto text-ink/25" size={40} />
            <p className="text-ink/70 mt-3">{orders.length === 0 ? "No orders yet" : "No orders in this view"}</p>
            <Link to="/restaurants" className="text-chili text-sm font-medium mt-1 inline-block">
              Browse restaurants
            </Link>
          </div>
        ) : (
          shown.map((order) => (
            <article key={order._id} className={`bg-paper border rounded-2xl p-5 ${active.includes(order.status) ? "border-chili/40 shadow-md shadow-chili/5" : "border-ink/10"}`}>
              <div className="flex gap-4">
                <Photo src={restaurantPhoto(order.restaurant || {}, 200, 200)} alt={order.restaurant?.name} label={order.restaurant?.name} className="w-16 h-16 rounded-xl shrink-0" />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap justify-between items-start gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-ink truncate">{order.restaurant?.name}</p>
                      <p className="font-mono text-[11px] text-ink/60 mt-0.5">
                        #{order._id.slice(-5).toUpperCase()} · {new Date(order.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full ${pill[order.status]}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-current" /> {statusLabels[order.status]}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink/75">{order.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
                </div>
              </div>

              {active.includes(order.status) && <Stepper status={order.status} />}

              <div className="flex flex-wrap justify-between items-center gap-3 mt-4 pt-4 border-t border-ink/10">
                <span className="text-sm text-ink/65">
                  {order.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"}
                  {order.discount > 0 && <span className="text-basil"> · saved {money(order.discount)}</span>}
                </span>
                <span className="font-display text-xl text-ink">{money(order.totalPrice)}</span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {trackable.includes(order.status) && (
                  <Link to={`/orders/${order._id}/track`} className="flex items-center gap-1.5 text-sm bg-chili hover:bg-chili-dark text-paper px-4 py-2 rounded-full transition-colors">
                    <MapPinned size={14} /> Track order
                  </Link>
                )}
                {order.status === "delivered" && order.restaurant?._id && (
                  <Link to={`/restaurants/${order.restaurant._id}`} className="text-sm border border-ink/25 px-4 py-2 rounded-full hover:border-ink/50">
                    Order again
                  </Link>
                )}
                {order.status === "delivered" && !order.isReviewed && reviewingId !== order._id && (
                  <button onClick={() => openReview(order._id)} className="flex items-center gap-1.5 text-sm border border-ink/25 px-4 py-2 rounded-full hover:border-ink/50">
                    <Star size={14} className="text-mango fill-mango" /> Rate this order
                  </button>
                )}
                {order.isReviewed && <span className="text-xs text-basil font-medium">Reviewed, thank you!</span>}
              </div>

              {reviewingId === order._id && (
                <div className="mt-4 border-t border-ink/10 pt-4">
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" onClick={() => setRating(n)} aria-label={`${n} stars`}>
                        <Star size={24} className={n <= rating ? "text-mango fill-mango" : "text-ink/25"} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="How was the food? (optional)"
                    rows={2}
                    maxLength={500}
                    className="w-full border border-ink/20 rounded-lg p-3 text-sm mt-3 outline-none focus:border-chili focus:ring-2 focus:ring-chili/15 resize-none bg-paper"
                  />
                  <div className="flex gap-2 mt-2">
                    <button onClick={() => submitReview(order._id)} disabled={submitting} className="text-sm bg-chili hover:bg-chili-dark text-paper px-5 py-2 rounded-full disabled:opacity-50">
                      {submitting ? "Saving..." : "Submit review"}
                    </button>
                    <button onClick={() => setReviewingId(null)} className="text-sm border border-ink/25 px-5 py-2 rounded-full">
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
};

export default OrderHistory;