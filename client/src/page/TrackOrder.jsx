import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Check, Bike, Phone, Navigation, Store, ChefHat, PackageCheck, Home, Wifi, WifiOff, Clock } from "lucide-react";
import api from "../service/api.js";
import { useSocket } from "../context/SocketContext.jsx";
import { useSocketEvent } from "../hook/useSocketEvent.js";
import { distanceKm, etaMinutes } from "../util/geo.js";
import LiveMap from "../component/LiveMap.jsx";
import PageLoader from "../component/PageLoader.jsx";
import toast from "react-hot-toast";

const steps = [
  { key: "placed", label: "Order placed", icon: Check },
  { key: "accepted", label: "Accepted", icon: Store },
  { key: "preparing", label: "Preparing", icon: ChefHat },
  { key: "ready", label: "Ready for pickup", icon: PackageCheck },
  { key: "pickedUp", label: "On the way", icon: Bike },
  { key: "delivered", label: "Delivered", icon: Home },
];

const POLL_MS = 8000; // safety net in case the live connection drops

const TrackOrder = () => {
  const { id } = useParams();
  const socket = useSocket();
  const [order, setOrder] = useState(null);
  const [riderPos, setRiderPos] = useState(null);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [, tick] = useState(0);
  const lastSocketFix = useRef(0);
  const lastFixAt = useRef(null);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await api.get(`/orders/${id}`);
      const o = res.data.order;
      setOrder(o);
      // the DB keeps the last GPS fix; use it unless a fresher live one just arrived
      const loc = o.riderLocation;
      if (loc?.lat != null && Date.now() - lastSocketFix.current > POLL_MS) {
        setRiderPos({ lat: loc.lat, lng: loc.lng });
        lastFixAt.current = loc.updatedAt ? new Date(loc.updatedAt).getTime() : Date.now();
      }
    } catch (err) {
      if (loading) toast.error(err.response?.data?.message || "Couldn't load this order");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    fetchOrder();
    const t = setInterval(fetchOrder, POLL_MS);
    const clock = setInterval(() => tick((n) => n + 1), 1000); // refreshes "updated Xs ago"
    return () => {
      clearInterval(t);
      clearInterval(clock);
    };
  }, [fetchOrder]);

  // join the live room for this order, and re-join after any reconnect
  useEffect(() => {
    if (!socket) return;
    const join = () => {
      setLive(true);
      socket.emit("order:join", id, (res) => {
        if (res && res.ok === false) setLive(false);
      });
    };
    const drop = () => setLive(false);
    if (socket.connected) join();
    socket.on("connect", join);
    socket.on("disconnect", drop);
    socket.on("connect_error", drop);
    return () => {
      socket.off("connect", join);
      socket.off("disconnect", drop);
      socket.off("connect_error", drop);
    };
  }, [socket, id]);

  useSocketEvent("order:status", (p) => {
    if (p.orderId === id) fetchOrder();
  });
  useSocketEvent("rider:location", (p) => {
    if (p.orderId !== id) return;
    lastSocketFix.current = Date.now();
    lastFixAt.current = Date.now();
    setRiderPos({ lat: p.lat, lng: p.lng });
  });

  if (loading) return <PageLoader />;
  if (!order) {
    return (
      <div className="text-center py-24">
        <p className="text-ink/60">We couldn't find this order.</p>
        <Link to="/orders" className="text-chili text-sm mt-2 inline-block">Back to my orders</Link>
      </div>
    );
  }

  const restaurantLoc = order.restaurant?.location?.lat != null ? { ...order.restaurant.location, name: order.restaurant.name } : null;
  const customerLoc = order.deliveryAddress?.lat != null ? { lat: order.deliveryAddress.lat, lng: order.deliveryAddress.lng } : null;
  const status = order.status;
  const failed = status === "rejected" || status === "cancelled";
  const riderActive = !!order.rider && (status === "ready" || status === "pickedUp");
  const rider = riderActive ? riderPos : null;
  const currentIndex = steps.findIndex((s) => s.key === status);

  // headline + ETA depend on which leg of the trip we're in
  let headline = "We've got your order";
  let sub = "";
  let etaMin = null;
  let routeTo = null;

  if (status === "placed") {
    headline = "Waiting for the restaurant";
    sub = `${order.restaurant?.name} will confirm your order shortly.`;
  } else if (status === "accepted" || status === "preparing") {
    headline = status === "accepted" ? "Order accepted" : "Your food is being prepared";
    sub = "We'll find a rider as soon as it's ready.";
    if (restaurantLoc && customerLoc) etaMin = 15 + etaMinutes(distanceKm(restaurantLoc, customerLoc));
  } else if (status === "ready" && !order.rider) {
    headline = "Finding you a rider";
    sub = "Your food is ready. A nearby rider will pick it up soon.";
  } else if (status === "ready") {
    headline = `${order.rider.name} is heading to the restaurant`;
    sub = rider ? "Follow the rider on the map." : "Waiting for the rider's first location update...";
    routeTo = "restaurant";
    if (rider && restaurantLoc && customerLoc)
      etaMin = etaMinutes(distanceKm(rider, restaurantLoc)) + 3 + etaMinutes(distanceKm(restaurantLoc, customerLoc));
  } else if (status === "pickedUp") {
    headline = "On the way to you";
    sub = rider ? `${order.rider?.name} has your order.` : "Waiting for the rider's location update...";
    routeTo = "customer";
    if (rider && customerLoc) etaMin = etaMinutes(distanceKm(rider, customerLoc));
  } else if (status === "delivered") {
    headline = "Delivered. Enjoy your meal!";
    sub = order.deliveredAt ? `Arrived at ${new Date(order.deliveredAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : "";
  } else if (failed) {
    headline = status === "rejected" ? "The restaurant couldn't take this order" : "This order was cancelled";
  }

  const distNow =
    rider && routeTo === "customer" && customerLoc
      ? distanceKm(rider, customerLoc)
      : rider && routeTo === "restaurant" && restaurantLoc
      ? distanceKm(rider, restaurantLoc)
      : null;

  const secondsAgo = lastFixAt.current ? Math.max(0, Math.round((Date.now() - lastFixAt.current) / 1000)) : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between">
        <Link to="/orders" className="flex items-center gap-1.5 text-ink/60 text-sm hover:text-ink">
          <ArrowLeft size={14} /> My orders
        </Link>
        <span
          className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-full ${
            live ? "bg-basil/15 text-basil" : "bg-mango/20 text-ink/70"
          }`}
        >
          {live ? <Wifi size={12} /> : <WifiOff size={12} />}
          {live ? "Live" : "Updating every few seconds"}
        </span>
      </div>

      {/* hero status */}
      <div className="mt-4 bg-ink text-paper rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-5">
        <div className="min-w-0">
          <p className="text-paper/50 text-xs">
            Order #{order._id.slice(-6).toUpperCase()} · {order.restaurant?.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl mt-1">{headline}</h1>
          {sub && <p className="text-paper/60 text-sm mt-1">{sub}</p>}
        </div>
        {etaMin != null && !failed && status !== "delivered" && (
          <div className="text-right">
            <p className="text-paper/50 text-xs">Estimated arrival</p>
            <p className="font-display text-4xl leading-none mt-1">
              {Math.max(1, Math.round(etaMin))}
              <span className="text-lg text-paper/60"> min</span>
            </p>
          </div>
        )}
      </div>

      {/* map */}
      {!failed && (
        <div className="mt-4">
          <LiveMap restaurant={restaurantLoc} customer={customerLoc} rider={rider} routeTo={routeTo} height="h-80 sm:h-[26rem]" />
          <div className="flex flex-wrap items-center justify-between gap-2 mt-2 text-xs text-ink/55">
            <span className="flex items-center gap-3">
              <span>🍴 Restaurant</span>
              <span>🏠 You</span>
              {riderActive && <span>🛵 Rider</span>}
            </span>
            {distNow != null && (
              <span className="flex items-center gap-1.5 text-ink/70">
                <Navigation size={12} className="text-chili" /> {distNow.toFixed(1)} km away
                {secondsAgo != null && (
                  <span className="text-ink/40 flex items-center gap-1 ml-2">
                    <Clock size={11} /> updated {secondsAgo < 60 ? `${secondsAgo}s` : `${Math.round(secondsAgo / 60)}m`} ago
                  </span>
                )}
              </span>
            )}
          </div>
          {!customerLoc && (
            <p className="mt-2 text-xs text-ink/50">This order has no delivery pin, so only the restaurant is shown.</p>
          )}
        </div>
      )}

      <div className="grid md:grid-cols-[1.1fr_1fr] gap-5 mt-5">
        {/* progress */}
        <div className="bg-paper border border-ink/10 rounded-2xl p-5">
          <p className="font-medium text-ink text-sm">Progress</p>
          {failed ? (
            <p className="mt-3 text-sm text-chili">This order was {status}.</p>
          ) : (
            <ol className="mt-4">
              {steps.map((s, i) => {
                const done = i <= currentIndex;
                const current = i === currentIndex;
                const Icon = s.icon;
                return (
                  <li key={s.key} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                          done ? "bg-basil text-paper" : "bg-ink/8 bg-paper-dim text-ink/30"
                        } ${current && status !== "delivered" ? "ring-4 ring-basil/20" : ""}`}
                      >
                        <Icon size={14} />
                      </span>
                      {i < steps.length - 1 && <span className={`w-0.5 flex-1 min-h-5 ${i < currentIndex ? "bg-basil" : "bg-ink/10"}`} />}
                    </div>
                    <p className={`pb-4 pt-1.5 text-sm ${done ? "text-ink" : "text-ink/40"} ${current ? "font-medium" : ""}`}>{s.label}</p>
                  </li>
                );
              })}
            </ol>
          )}
        </div>

        <div className="space-y-5">
          {order.rider && !failed && status !== "delivered" && (
            <div className="bg-paper border border-ink/10 rounded-2xl p-5 flex items-center gap-4">
              <span className="w-12 h-12 rounded-full bg-chili/10 text-chili flex items-center justify-center">
                <Bike size={22} />
              </span>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-ink/50">Your rider</p>
                <p className="font-medium text-ink truncate">{order.rider.name}</p>
              </div>
              {order.rider.phone && (
                <a href={`tel:${order.rider.phone}`} className="flex items-center gap-1.5 text-sm bg-ink text-paper px-4 py-2 rounded-full">
                  <Phone size={14} /> Call
                </a>
              )}
            </div>
          )}

          <div className="bg-paper border border-ink/10 rounded-2xl p-5">
            <p className="font-medium text-ink text-sm">Order summary</p>
            <ul className="mt-3 space-y-1.5 text-sm text-ink/75">
              {order.items.map((i, idx) => (
                <li key={idx} className="flex justify-between">
                  <span><span className="text-ink/40">{i.qty}×</span> {i.name}</span>
                  <span>Rs. {i.price * i.qty}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-ink/10 mt-3 pt-3 text-sm space-y-1">
              {order.discount > 0 && (
                <div className="flex justify-between text-basil"><span>Discount {order.couponCode && `(${order.couponCode})`}</span><span>-Rs. {order.discount}</span></div>
              )}
              <div className="flex justify-between font-medium text-ink"><span>Total</span><span>Rs. {order.totalPrice}</span></div>
              <p className="text-xs text-ink/45">{order.paymentMethod === "cod" ? "Pay cash on delivery" : "Paid online"}</p>
            </div>
            <p className="text-xs text-ink/50 mt-3 border-t border-ink/10 pt-3">{order.deliveryAddress?.addressLine}</p>
          </div>

          {status === "delivered" && !order.isReviewed && (
            <Link to="/orders" className="block text-center bg-chili hover:bg-chili-dark text-paper text-sm py-3 rounded-full">
              Rate this order
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default TrackOrder;