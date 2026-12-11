import { useState, useEffect, useCallback, useRef } from "react";
import {
  Store,
  MapPin,
  Phone,
  Wallet,
  PackageCheck,
  Bike,
  Navigation,
  Radio,
  Power,
  Clock,
  CheckCircle2,
  PlayCircle,
  Square,
  TrendingUp,
} from "lucide-react";
import api from "../service/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import { useSocketEvent } from "../hook/useSocketEvent.js";
import { distanceKm } from "../util/geo.js";
import LiveMap from "../component/LiveMap.jsx";
import PageLoader from "../component/PageLoader.jsx";
import toast from "react-hot-toast";

const ONLINE_KEY = "quickbite_rider_online";
const FEE = 50;
const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;
const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: "short" });
const navUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;

const ago = (iso) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  return `${Math.round(m / 60)} h ago`;
};

const Kpi = ({ icon: Icon, label, value, dark }) => (
  <div className={`rounded-2xl p-4 ${dark ? "bg-ink text-paper" : "bg-paper border border-ink/10"}`}>
    <div className="flex items-center justify-between">
      <p className={`text-xs ${dark ? "text-paper/60" : "text-ink/50"}`}>{label}</p>
      <Icon size={15} className={dark ? "text-mango" : "text-chili"} />
    </div>
    <p className={`font-display text-2xl mt-2 ${dark ? "" : "text-ink"}`}>{value}</p>
  </div>
);

const RiderDashboard = () => {
  const { user } = useAuth();
  const socket = useSocket();
  const [online, setOnline] = useState(() => {
    try {
      return localStorage.getItem(ONLINE_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const [tab, setTab] = useState("deliveries");
  const [available, setAvailable] = useState([]);
  const [active, setActive] = useState([]);
  const [history, setHistory] = useState([]);
  const [earnings, setEarnings] = useState({ total: 0, today: 0, count: 0, daily: [] });
  const [loading, setLoading] = useState(true);
  const [myPos, setMyPos] = useState(null);
  const [gpsError, setGpsError] = useState(false);
  const [simMode, setSimMode] = useState(false);
  const [busy, setBusy] = useState(false);
  const simTimer = useRef(null);
  const lastEmit = useRef(0);

  const job = active[0] || null; // one delivery at a time

  const load = useCallback(async () => {
    try {
      const [a, act, h, e] = await Promise.all([
        api.get("/rider/orders/available"),
        api.get("/rider/orders/active"),
        api.get("/rider/orders/history"),
        api.get("/rider/earnings"),
      ]);
      setAvailable(a.data.orders);
      setActive(act.data.orders);
      setHistory(h.data.orders);
      setEarnings(e.data);
    } catch {
      /* keep what we have */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 15000);
    return () => clearInterval(t);
  }, [load]);

  useSocketEvent("order:available", () => {
    toast("New delivery available", { icon: "🛵" });
    load();
  });
  useSocketEvent("notification", () => load());

  const toggleOnline = () => {
    const next = !online;
    setOnline(next);
    try {
      localStorage.setItem(ONLINE_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    toast(next ? "You're online. Deliveries will appear here." : "You're offline.", { icon: next ? "🟢" : "⚪" });
  };

  // ---- send a position to the customer (throttled by the server too) ----
  const emitPosition = useCallback(
    (lat, lng, orderId) => {
      setMyPos({ lat, lng });
      const now = Date.now();
      if (now - lastEmit.current < 1800) return;
      lastEmit.current = now;
      socket?.emit("rider:location", { orderId, lat, lng });
    },
    [socket]
  );

  const jobId = job?._id;
  const jobStatus = job?.status;

  // ---- real GPS: shared from the moment you accept until delivery ----
  useEffect(() => {
    if (!jobId || simMode) return;
    if (!navigator.geolocation) {
      setGpsError(true);
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsError(false);
        emitPosition(pos.coords.latitude, pos.coords.longitude, jobId);
      },
      () => setGpsError(true),
      { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [jobId, simMode, emitPosition]);

  // ---- demo trip: leg 1 = to the restaurant, leg 2 = to the customer ----
  useEffect(() => {
    clearInterval(simTimer.current);
    if (!simMode || !job) return;
    const rest = job.restaurant?.location;
    const cust = job.deliveryAddress;
    if (!rest?.lat || cust?.lat == null) {
      toast.error("Demo needs the restaurant and customer pins");
      setSimMode(false);
      return;
    }
    const from = jobStatus === "pickedUp" ? rest : { lat: rest.lat + 0.011, lng: rest.lng - 0.009 };
    const to = jobStatus === "pickedUp" ? cust : rest;
    const steps = 18;
    let i = 0;
    emitPosition(from.lat, from.lng, jobId);
    simTimer.current = setInterval(() => {
      i += 1;
      const k = Math.min(1, i / steps);
      lastEmit.current = 0; // the demo manages its own pace
      emitPosition(from.lat + (to.lat - from.lat) * k, from.lng + (to.lng - from.lng) * k, jobId);
      if (k >= 1) clearInterval(simTimer.current);
    }, 2200);
    return () => clearInterval(simTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simMode, jobId, jobStatus]);

  // stop the demo when the delivery ends
  useEffect(() => {
    if (!jobId) setSimMode(false);
  }, [jobId]);

  // one quiet location read so available jobs can show "distance to pickup"
  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (p) => setMyPos((cur) => cur || { lat: p.coords.latitude, lng: p.coords.longitude }),
      () => {},
      { timeout: 6000, maximumAge: 120000 }
    );
  }, []);

  const accept = async (orderId) => {
    setBusy(true);
    try {
      await api.put(`/rider/orders/${orderId}/accept`);
      toast.success("Delivery accepted. Head to the restaurant.");
      setTab("deliveries");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't accept order");
      load();
    } finally {
      setBusy(false);
    }
  };

  const setStatus = async (orderId, status) => {
    setBusy(true);
    try {
      await api.put(`/rider/orders/${orderId}/status`, { status });
      toast.success(status === "delivered" ? "Delivery completed. Nice work!" : "Marked as picked up");
      await load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update delivery");
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <PageLoader />;

  const maxEarn = Math.max(1, ...earnings.daily.map((d) => d.earned));
  const rest = job?.restaurant?.location?.lat != null ? { ...job.restaurant.location, name: job.restaurant.name } : null;
  const cust = job?.deliveryAddress?.lat != null ? { lat: job.deliveryAddress.lat, lng: job.deliveryAddress.lng } : null;
  const toRestaurant = jobStatus === "ready";
  const target = toRestaurant ? rest : cust;
  const distToTarget = myPos && target ? distanceKm(myPos, target) : null;
  const cashDue = job && job.paymentMethod === "cod" && job.paymentStatus !== "paid";

  return (
    <div className="max-w-6xl mx-auto">
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-ink/50">Rider console</p>
          <h1 className="font-display text-3xl text-ink">Hi, {user.name.split(" ")[0]}</h1>
        </div>
        <button
          onClick={toggleOnline}
          disabled={!!job}
          title={job ? "Finish your delivery first" : ""}
          className={`flex items-center gap-2.5 rounded-full pl-4 pr-2 py-2 text-sm border transition-colors disabled:opacity-60 ${
            online ? "bg-basil/10 border-basil/40 text-basil" : "bg-paper border-ink/15 text-ink/60"
          }`}
        >
          <Power size={15} /> {online ? "You're online" : "You're offline"}
          <span className={`w-10 h-6 rounded-full p-0.5 transition-colors ${online ? "bg-basil" : "bg-ink/20"}`}>
            <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${online ? "translate-x-4" : ""}`} />
          </span>
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <Kpi dark icon={Wallet} label="Earned today" value={money(earnings.today)} />
        <Kpi icon={TrendingUp} label="Total earnings" value={money(earnings.total)} />
        <Kpi icon={PackageCheck} label="Deliveries done" value={earnings.count} />
        <Kpi icon={Clock} label="Per delivery" value={money(FEE)} />
      </div>

      <div className="grid lg:grid-cols-[1.7fr_1fr] gap-6 mt-6 items-start">
        {/* MAIN */}
        <div>
          <div className="flex gap-2 mb-4">
            {[
              ["deliveries", job ? "Active delivery" : "Available"],
              ["history", "History"],
            ].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`text-sm px-4 py-1.5 rounded-full transition-colors ${
                  tab === k ? "bg-ink text-paper" : "bg-paper border border-ink/15 text-ink/70"
                }`}
              >
                {label}
                {k === "deliveries" && !job && online && available.length > 0 && (
                  <span className="ml-2 bg-chili text-paper text-[10px] rounded-full px-1.5 py-0.5">{available.length}</span>
                )}
              </button>
            ))}
          </div>

          {/* ---------- ACTIVE DELIVERY ---------- */}
          {tab === "deliveries" && job && (
            <div className="bg-paper border border-ink/10 rounded-2xl overflow-hidden">
              <div className={`px-5 py-3 text-sm flex items-center justify-between ${toRestaurant ? "bg-mango/20" : "bg-basil/15"}`}>
                <span className="font-medium text-ink flex items-center gap-2">
                  {toRestaurant ? <Store size={16} /> : <MapPin size={16} />}
                  {toRestaurant ? "Step 1 of 2 · Go to the restaurant" : "Step 2 of 2 · Deliver to the customer"}
                </span>
                {distToTarget != null && <span className="text-ink/60 text-xs">{distToTarget.toFixed(1)} km to go</span>}
              </div>

              <div className="p-5">
                <LiveMap restaurant={rest} customer={cust} rider={myPos} routeTo={toRestaurant ? "restaurant" : "customer"} height="h-72" />

                <div className="flex flex-wrap items-center justify-between gap-2 mt-3">
                  <span
                    className={`flex items-center gap-1.5 text-xs px-3 py-1 rounded-full ${
                      gpsError && !simMode ? "bg-chili/10 text-chili" : "bg-basil/15 text-basil"
                    }`}
                  >
                    <Radio size={12} className={gpsError && !simMode ? "" : "animate-pulse"} />
                    {simMode
                      ? "Demo trip running"
                      : gpsError
                      ? "GPS unavailable. Allow location, or use the demo trip"
                      : "Sharing your live location with the customer"}
                  </span>
                  {simMode ? (
                    <button onClick={() => setSimMode(false)} className="flex items-center gap-1.5 text-xs text-ink/70 border border-ink/15 px-3 py-1 rounded-full">
                      <Square size={11} /> Stop demo
                    </button>
                  ) : (
                    <button onClick={() => setSimMode(true)} className="flex items-center gap-1.5 text-xs text-chili border border-chili/30 px-3 py-1 rounded-full hover:bg-chili/5">
                      <PlayCircle size={13} /> Simulate trip (demo)
                    </button>
                  )}
                </div>

                {/* stops */}
                <div className="mt-5 grid sm:grid-cols-2 gap-3">
                  <div className={`rounded-xl border p-4 ${toRestaurant ? "border-mango bg-mango/5" : "border-ink/10 opacity-70"}`}>
                    <p className="text-[11px] uppercase tracking-wide text-ink/40 flex items-center gap-1.5"><Store size={12} /> Pickup</p>
                    <p className="font-medium text-ink mt-1">{job.restaurant?.name}</p>
                    <p className="text-xs text-ink/55 mt-0.5">{job.restaurant?.address}</p>
                    {rest && (
                      <a href={navUrl(rest.lat, rest.lng)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-chili font-medium mt-2">
                        <Navigation size={12} /> Navigate
                      </a>
                    )}
                  </div>
                  <div className={`rounded-xl border p-4 ${!toRestaurant ? "border-basil bg-basil/5" : "border-ink/10 opacity-70"}`}>
                    <p className="text-[11px] uppercase tracking-wide text-ink/40 flex items-center gap-1.5"><MapPin size={12} /> Drop-off</p>
                    <p className="font-medium text-ink mt-1">{job.customer?.name}</p>
                    <p className="text-xs text-ink/55 mt-0.5">{job.deliveryAddress?.addressLine}</p>
                    <div className="flex items-center gap-3 mt-2">
                      {cust && (
                        <a href={navUrl(cust.lat, cust.lng)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-chili font-medium">
                          <Navigation size={12} /> Navigate
                        </a>
                      )}
                      {job.customer?.phone && (
                        <a href={`tel:${job.customer.phone}`} className="inline-flex items-center gap-1 text-xs text-ink/70">
                          <Phone size={12} /> {job.customer.phone}
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <ul className="mt-4 text-sm text-ink/70 space-y-1">
                  {job.items.map((i, idx) => (
                    <li key={idx}><span className="text-ink/40">{i.qty}×</span> {i.name}</li>
                  ))}
                </ul>

                <div className="mt-5 pt-4 border-t border-ink/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {cashDue ? `Collect ${money(job.totalPrice)} cash` : "Paid online. Nothing to collect"}
                    </p>
                    <p className="text-xs text-basil">You earn {money(FEE)}</p>
                  </div>
                  {toRestaurant ? (
                    <button
                      onClick={() => setStatus(job._id, "pickedUp")}
                      disabled={busy}
                      className="bg-ink hover:bg-ink-soft text-paper text-sm px-6 py-3 rounded-full disabled:opacity-50"
                    >
                      I've picked up the order
                    </button>
                  ) : (
                    <button
                      onClick={() => setStatus(job._id, "delivered")}
                      disabled={busy}
                      className="bg-basil hover:bg-basil/90 text-paper text-sm px-6 py-3 rounded-full flex items-center gap-2 disabled:opacity-50"
                    >
                      <CheckCircle2 size={16} /> Mark as delivered
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ---------- AVAILABLE ---------- */}
          {tab === "deliveries" && !job && (
            <div className="space-y-4">
              {!online ? (
                <div className="bg-paper border border-ink/10 rounded-2xl text-center py-16 px-6">
                  <Power className="mx-auto text-ink/20" size={40} />
                  <p className="text-ink mt-3 font-medium">You're offline</p>
                  <p className="text-ink/50 text-sm mt-1">Go online to see deliveries that are ready for pickup.</p>
                  <button onClick={toggleOnline} className="mt-5 bg-basil text-paper text-sm px-6 py-2.5 rounded-full">Go online</button>
                </div>
              ) : available.length === 0 ? (
                <div className="bg-paper border border-ink/10 rounded-2xl text-center py-16 px-6">
                  <Bike className="mx-auto text-ink/20" size={40} />
                  <p className="text-ink mt-3 font-medium">No deliveries right now</p>
                  <p className="text-ink/50 text-sm mt-1">Stay online. New orders appear here the moment a kitchen marks them ready.</p>
                </div>
              ) : (
                available.map((o) => {
                  const rl = o.restaurant?.location;
                  const toPickup = myPos && rl?.lat != null ? distanceKm(myPos, rl) : null;
                  const trip = rl?.lat != null && o.deliveryAddress?.lat != null ? distanceKm(rl, o.deliveryAddress) : null;
                  return (
                    <div key={o._id} className="bg-paper border border-ink/10 rounded-2xl p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-medium text-ink">{o.restaurant?.name}</p>
                          <p className="text-xs text-ink/50 mt-0.5">Ready {ago(o.updatedAt || o.createdAt)} · {o.items.length} item{o.items.length > 1 ? "s" : ""}</p>
                        </div>
                        <span className="bg-basil/15 text-basil text-sm font-semibold px-3 py-1 rounded-full">{money(FEE)}</span>
                      </div>

                      <div className="mt-4 flex gap-3 text-sm">
                        <div className="flex flex-col items-center pt-1">
                          <span className="w-2.5 h-2.5 rounded-full bg-mango" />
                          <span className="w-px flex-1 bg-ink/15 my-1" />
                          <span className="w-2.5 h-2.5 rounded-full bg-basil" />
                        </div>
                        <div className="space-y-3 min-w-0">
                          <div>
                            <p className="text-ink truncate">{o.restaurant?.address}</p>
                            {toPickup != null && <p className="text-[11px] text-ink/45">{toPickup.toFixed(1)} km from you</p>}
                          </div>
                          <div>
                            <p className="text-ink truncate">{o.deliveryAddress?.addressLine}</p>
                            {trip != null && <p className="text-[11px] text-ink/45">{trip.toFixed(1)} km delivery trip</p>}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mt-4 pt-4 border-t border-ink/10">
                        <span className="text-xs text-ink/55">
                          {o.paymentMethod === "cod" && o.paymentStatus !== "paid" ? `Cash on delivery · ${money(o.totalPrice)}` : "Paid online"}
                        </span>
                        <button
                          onClick={() => accept(o._id)}
                          disabled={busy}
                          className="bg-chili hover:bg-chili-dark text-paper text-sm px-6 py-2.5 rounded-full disabled:opacity-50"
                        >
                          Accept delivery
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ---------- HISTORY ---------- */}
          {tab === "history" && (
            <div className="bg-paper border border-ink/10 rounded-2xl divide-y divide-ink/10">
              {history.length === 0 ? (
                <p className="text-sm text-ink/50 text-center py-14">No completed deliveries yet.</p>
              ) : (
                history.map((o) => (
                  <div key={o._id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">{o.restaurant?.name} → {o.customer?.name}</p>
                      <p className="text-xs text-ink/45 mt-0.5">{o.deliveredAt ? new Date(o.deliveredAt).toLocaleString() : ""}</p>
                    </div>
                    <span className="text-sm font-semibold text-basil shrink-0">+{money(o.riderEarning)}</span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* SIDEBAR */}
        <aside className="space-y-6">
          <div className="bg-paper border border-ink/10 rounded-2xl p-5">
            <p className="font-medium text-ink text-sm">Earnings, last 7 days</p>
            <div className="flex items-end gap-2 h-32 mt-5">
              {earnings.daily.map((d, i, arr) => (
                <div key={d.date} className="flex-1 h-full flex flex-col items-center justify-end">
                  <div
                    className={`w-full rounded-t ${i === arr.length - 1 ? "bg-chili" : "bg-chili/30"}`}
                    style={{ height: `${(d.earned / maxEarn) * 100}%`, minHeight: d.earned ? 5 : 2 }}
                    title={`${money(d.earned)} · ${d.count} deliveries`}
                  />
                  <span className="text-[10px] text-ink/40 mt-1.5">{dayLabel(d.date)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-ink text-paper rounded-2xl p-5">
            <p className="font-medium text-sm">How it works</p>
            <ol className="mt-3 space-y-2.5 text-sm text-paper/70 list-decimal list-inside">
              <li>Accept a delivery that's ready for pickup.</li>
              <li>Ride to the restaurant and tap "picked up".</li>
              <li>Your live location is shared with the customer.</li>
              <li>Hand over the food and tap "delivered".</li>
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default RiderDashboard;