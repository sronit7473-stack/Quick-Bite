import { useState, useEffect, useCallback, useRef } from "react";
import { Link } from "react-router-dom";
import {
  Clock,
  Store,
  MapPin,
  Phone,
  Bike,
  Search,
  LayoutGrid,
  List,
  Volume2,
  VolumeX,
  Inbox,
  Flame,
  PackageCheck,
  Wallet,
  Check,
} from "lucide-react";
import api from "../service/api.js";
import { useSocketEvent } from "../hook/useSocketEvent.js";
import PageLoader from "../component/PageLoader.jsx";
import PageHeader from "../component/PageHeader.jsx";
import StatTile from "../component/StatTile.jsx";
import toast from "react-hot-toast";

const SOUND_KEY = "quickbite_order_sound";

// One column per stage of the kitchen workflow
const columns = [
  { key: "new", title: "New", hint: "Needs your answer", statuses: ["placed"], bar: "bg-mango" },
  { key: "kitchen", title: "In the kitchen", hint: "Cooking now", statuses: ["accepted", "preparing"], bar: "bg-basil" },
  { key: "out", title: "Ready / on the way", hint: "With the rider", statuses: ["ready", "pickedUp"], bar: "bg-chili" },
  { key: "done", title: "Completed", hint: "Latest 15", statuses: ["delivered", "rejected", "cancelled"], bar: "bg-ink/40" },
];

const actions = {
  placed: [
    { next: "rejected", label: "Reject", style: "border border-ink/20 text-ink/75 hover:border-chili hover:text-chili" },
    { next: "accepted", label: "Accept", style: "bg-basil hover:opacity-90 text-paper" },
  ],
  accepted: [{ next: "preparing", label: "Start preparing", style: "bg-ink hover:bg-ink-soft text-paper" }],
  preparing: [{ next: "ready", label: "Mark ready", style: "bg-chili hover:bg-chili-dark text-paper" }],
};

const statusText = {
  placed: "New order",
  accepted: "Accepted",
  preparing: "Preparing",
  ready: "Waiting for rider",
  pickedUp: "Out for delivery",
  delivered: "Delivered",
  rejected: "Rejected",
  cancelled: "Cancelled",
};

const pill = {
  placed: "bg-mango/25 text-ink",
  accepted: "bg-basil/15 text-basil",
  preparing: "bg-basil/15 text-basil",
  ready: "bg-chili/12 text-chili",
  pickedUp: "bg-chili/12 text-chili",
  delivered: "bg-ink/10 text-ink/70",
  rejected: "bg-chili/12 text-chili",
  cancelled: "bg-ink/10 text-ink/70",
};

const stages = ["placed", "accepted", "preparing", "ready", "pickedUp", "delivered"];

const minutesSince = (iso) => Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
const ago = (iso) => {
  const m = minutesSince(iso);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h` : new Date(iso).toLocaleDateString();
};
const money = (n) => `Rs. ${Number(n || 0).toLocaleString()}`;
const shortId = (o) => `#${o._id.slice(-5).toUpperCase()}`;
const isToday = (iso) => new Date(iso).toDateString() === new Date().toDateString();

// short double beep, no audio file needed
const beep = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.22].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.2);
    });
  } catch {
    /* sound is optional */
  }
};

const Status = ({ status }) => (
  <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-full ${pill[status]}`}>
    <span className="w-1.5 h-1.5 rounded-full bg-current" /> {statusText[status]}
  </span>
);

// age of the order; turns amber then red while a new order is still unanswered
const Age = ({ order }) => {
  const m = minutesSince(order.createdAt);
  const waiting = order.status === "placed";
  const tone = waiting && m >= 10 ? "text-chili font-semibold" : waiting && m >= 5 ? "text-[#a16207] font-semibold" : "text-ink/60";
  return (
    <span className={`font-mono text-[11px] flex items-center gap-1 ${tone}`}>
      <Clock size={11} /> {ago(order.createdAt)}
    </span>
  );
};

const Progress = ({ status }) => {
  const idx = stages.indexOf(status);
  if (idx < 0) return null;
  return (
    <div className="flex gap-1 mt-3" aria-label={`Stage ${idx + 1} of ${stages.length}`}>
      {stages.map((s, i) => (
        <span key={s} className={`h-1 flex-1 rounded-full ${i <= idx ? "bg-chili" : ""}`} style={i > idx ? { background: "rgb(20 17 15 / .12)" } : undefined} />
      ))}
    </div>
  );
};

const Buttons = ({ order, onChange, size = "sm" }) => (
  <div className="flex gap-2">
    {(actions[order.status] || []).map((a) => (
      <button
        key={a.next}
        onClick={() => onChange(order._id, a.next)}
        className={`${size === "sm" ? "text-xs px-3 py-1.5" : "text-sm px-4 py-2"} rounded-lg font-medium transition-colors ${a.style}`}
      >
        {a.label}
      </button>
    ))}
  </div>
);

const OrderCard = ({ order, onChange }) => (
  <div className={`bg-paper border rounded-xl p-4 shadow-sm ${order.status === "placed" ? "border-mango ring-1 ring-mango/40" : "border-ink/10"}`}>
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="font-mono text-[11px] text-ink/55 tracking-wide">{shortId(order)}</p>
        <p className="text-sm font-semibold text-ink truncate mt-0.5">{order.customer?.name || "Customer"}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-semibold text-ink">{money(order.totalPrice)}</p>
        <Age order={order} />
      </div>
    </div>

    <ul className="mt-3 space-y-1.5 text-sm">
      {order.items.map((i, idx) => (
        <li key={idx} className="flex items-center gap-2 text-ink/80">
          <span className="font-mono text-[11px] rounded px-1.5 py-0.5 text-ink" style={{ background: "rgb(20 17 15 / .08)" }}>{i.qty}×</span>
          <span className="truncate">{i.name}</span>
        </li>
      ))}
    </ul>

    <p className="text-[11px] text-ink/60 mt-3 flex items-start gap-1">
      <MapPin size={11} className="mt-0.5 shrink-0" /> <span className="line-clamp-2">{order.deliveryAddress?.addressLine}</span>
    </p>
    {order.customer?.phone && ["accepted", "preparing", "ready"].includes(order.status) && (
      <a href={`tel:${order.customer.phone}`} className="text-[11px] text-ink/70 mt-1 flex items-center gap-1 font-mono">
        <Phone size={10} /> {order.customer.phone}
      </a>
    )}
    {order.rider && ["ready", "pickedUp"].includes(order.status) && (
      <p className="text-[11px] text-basil mt-2 flex items-center gap-1 font-medium">
        <Bike size={12} /> Rider: {order.rider.name}
      </p>
    )}

    <Progress status={order.status} />

    <div className="flex items-center justify-between gap-2 mt-3 pt-3 border-t border-ink/10">
      <Status status={order.status} />
      <Buttons order={order} onChange={onChange} />
    </div>
  </div>
);

const RestaurantOrders = () => {
  const [orders, setOrders] = useState(null);
  const [noRestaurant, setNoRestaurant] = useState(false);
  const [tab, setTab] = useState("new"); // mobile: one column at a time
  const [view, setView] = useState("board");
  const [query, setQuery] = useState("");
  const [, setTick] = useState(0);
  const [sound, setSound] = useState(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const knownNew = useRef(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const fetchOrders = useCallback(async () => {
    try {
      const res = await api.get("/orders/restaurant");
      const list = res.data.orders;
      // beep when an order we haven't seen before arrives
      const newIds = list.filter((o) => o.status === "placed").map((o) => o._id);
      if (knownNew.current && newIds.some((id) => !knownNew.current.has(id)) && soundRef.current) beep();
      knownNew.current = new Set(newIds);
      setOrders(list);
      setNoRestaurant(false);
    } catch (err) {
      if (err.response?.status === 404) setNoRestaurant(true);
      else toast.error("Couldn't load orders");
      setOrders((o) => o || []);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const t = setInterval(fetchOrders, 30000); // safety net; sockets do the fast updates
    const clock = setInterval(() => setTick((n) => n + 1), 30000); // keeps the "x min" timers fresh
    return () => {
      clearInterval(t);
      clearInterval(clock);
    };
  }, [fetchOrders]);

  useSocketEvent("notification", () => fetchOrders());

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    try {
      localStorage.setItem(SOUND_KEY, next ? "1" : "0");
    } catch {
      /* ignore */
    }
    if (next) beep();
  };

  const change = async (orderId, next) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status: next });
      toast.success(`Order ${statusText[next].toLowerCase()}`);
      fetchOrders();
    } catch (err) {
      toast.error(err.response?.data?.message || "Couldn't update order");
    }
  };

  if (noRestaurant) {
    return (
      <div className="max-w-md mx-auto py-20 text-center">
        <Store className="mx-auto text-ink/20" size={40} />
        <p className="text-ink mt-3 font-medium">No restaurant linked to this account</p>
        <Link to="/restaurant/profile" className="inline-block mt-5 bg-chili hover:bg-chili-dark text-paper text-sm px-5 py-2.5 rounded-full">
          Create restaurant profile
        </Link>
      </div>
    );
  }
  if (!orders) return <PageLoader />;

  const q = query.trim().toLowerCase();
  const visible = q
    ? orders.filter((o) => `${o._id.slice(-5)} ${o.customer?.name || ""} ${o.items.map((i) => i.name).join(" ")}`.toLowerCase().includes(q))
    : orders;

  const grouped = Object.fromEntries(
    columns.map((c) => [c.key, visible.filter((o) => c.statuses.includes(o.status)).slice(0, c.key === "done" ? 15 : 100)])
  );

  const todayDelivered = orders.filter((o) => o.status === "delivered" && isToday(o.createdAt));
  const count = (list) => orders.filter((o) => list.includes(o.status)).length;
  const waitingNew = count(["placed"]);

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader eyebrow="Live / Orders" title="Order board" subtitle="New orders appear instantly. Move each one along as you cook.">
        <span className="inline-flex items-center gap-2 text-xs font-mono bg-basil/12 text-basil px-3 py-1.5 rounded-full">
          <span className="relative flex w-2 h-2">
            <span className="absolute inline-flex w-full h-full rounded-full bg-basil opacity-60 animate-ping" />
            <span className="relative inline-flex w-2 h-2 rounded-full bg-basil" />
          </span>
          LIVE
        </span>
        <button
          onClick={toggleSound}
          title={sound ? "Sound alerts on" : "Sound alerts off"}
          className="flex items-center gap-1.5 text-xs border border-ink/20 rounded-full px-3 py-1.5 hover:border-ink/40"
        >
          {sound ? <Volume2 size={14} /> : <VolumeX size={14} className="text-ink/50" />} {sound ? "Alerts on" : "Alerts off"}
        </button>
      </PageHeader>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mt-5">
        <StatTile tone={waitingNew > 0 ? "dark" : "light"} icon={Inbox} label="Waiting for you" value={waitingNew} hint={waitingNew ? "Answer within 5 min" : "All clear"} />
        <StatTile icon={Flame} label="In kitchen" value={count(["accepted", "preparing"])} hint="Accepted + preparing" accent="text-basil" />
        <StatTile icon={Bike} label="With riders" value={count(["ready", "pickedUp"])} hint="Ready or out" />
        <StatTile icon={PackageCheck} label="Delivered today" value={todayDelivered.length} hint="Completed orders" accent="text-basil" />
        <StatTile icon={Wallet} label="Revenue today" value={money(todayDelivered.reduce((s, o) => s + (o.totalPrice || 0), 0))} hint="Delivered orders only" />
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-3 mt-6">
        <div className="flex items-center gap-2 bg-paper border border-ink/15 rounded-full px-4 flex-1 min-w-52 max-w-md">
          <Search size={15} className="text-ink/45" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by order ID, customer or dish"
            className="w-full bg-transparent py-2 text-sm outline-none"
          />
        </div>
        <div className="flex bg-paper border border-ink/15 rounded-full p-0.5 text-xs ml-auto">
          {[
            ["board", "Board", LayoutGrid],
            ["list", "List", List],
          ].map(([k, label, Icon]) => (
            <button
              key={k}
              onClick={() => setView(k)}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition-colors ${view === k ? "bg-ink text-paper" : "text-ink/70"}`}
            >
              <Icon size={13} /> {label}
            </button>
          ))}
        </div>
      </div>

      {view === "board" ? (
        <>
          {/* mobile column switcher */}
          <div className="flex gap-2 mt-5 overflow-x-auto no-scrollbar lg:hidden">
            {columns.map((c) => (
              <button
                key={c.key}
                onClick={() => setTab(c.key)}
                className={`text-sm px-4 py-1.5 rounded-full whitespace-nowrap ${tab === c.key ? "bg-ink text-paper" : "bg-paper border border-ink/15 text-ink/70"}`}
              >
                {c.title} ({grouped[c.key].length})
              </button>
            ))}
          </div>

          <div className="grid lg:grid-cols-4 gap-4 mt-5 items-start">
            {columns.map((c) => (
              <section key={c.key} className={`${tab === c.key ? "block" : "hidden"} lg:block bg-paper-dim/70 rounded-2xl overflow-hidden border border-ink/10`}>
                <div className={`h-1 ${c.bar}`} />
                <header className="flex items-center gap-2 px-4 pt-3 pb-3">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">{c.title}</h2>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-ink/50">{c.hint}</p>
                  </div>
                  <span className="ml-auto font-mono text-xs bg-paper border border-ink/10 rounded-full px-2.5 py-0.5 text-ink">{grouped[c.key].length}</span>
                </header>
                <div className="space-y-3 px-3 pb-3 min-h-20">
                  {grouped[c.key].map((o) => (
                    <OrderCard key={o._id} order={o} onChange={change} />
                  ))}
                  {grouped[c.key].length === 0 && (
                    <p className="text-xs text-ink/50 text-center py-8 border border-dashed border-ink/20 rounded-xl">Nothing here</p>
                  )}
                </div>
              </section>
            ))}
          </div>
        </>
      ) : (
        <div className="mt-5 bg-paper border border-ink/10 rounded-2xl overflow-x-auto">
          <table className="w-full text-sm min-w-[760px]">
            <thead>
              <tr className="text-left font-mono text-[10px] uppercase tracking-[0.14em] text-ink/55 border-b border-ink/10">
                {["Order", "Customer", "Items", "Total", "Status", "Age", ""].map((h) => (
                  <th key={h} className="px-4 py-3 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {visible.map((o) => (
                <tr key={o._id} className={o.status === "placed" ? "bg-mango/10" : ""}>
                  <td className="px-4 py-3 font-mono text-xs">{shortId(o)}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-ink">{o.customer?.name || "Customer"}</p>
                    <p className="text-[11px] text-ink/55 truncate max-w-48">{o.deliveryAddress?.addressLine}</p>
                  </td>
                  <td className="px-4 py-3 text-ink/80 max-w-56 truncate">{o.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</td>
                  <td className="px-4 py-3 font-medium">{money(o.totalPrice)}</td>
                  <td className="px-4 py-3"><Status status={o.status} /></td>
                  <td className="px-4 py-3"><Age order={o} /></td>
                  <td className="px-4 py-3"><Buttons order={o} onChange={change} /></td>
                </tr>
              ))}
              {visible.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-ink/55">
                    <Check className="mx-auto mb-2 text-ink/30" size={20} /> No orders match.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default RestaurantOrders;