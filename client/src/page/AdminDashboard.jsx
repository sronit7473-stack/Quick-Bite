import { useState, useEffect, useCallback } from "react";
import { Users, Store, Bike, ShoppingBag, Wallet, Trash2 } from "lucide-react";
import api from "../service/api.js";
import toast from "react-hot-toast";

const tabs = [
  { key: "overview", label: "Overview" },
  { key: "users", label: "Users & riders" },
  { key: "restaurants", label: "Restaurants" },
  { key: "foods", label: "Foods" },
  { key: "orders", label: "Orders" },
  { key: "coupons", label: "Coupons" },
];

const inputClass =
  "border border-ink/15 rounded-md px-3 py-2 text-sm outline-none focus:border-chili bg-transparent w-full";

const errMsg = (err, fallback) =>
  err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || fallback;

const StatCard = ({ icon: Icon, label, value, dark }) => (
  <div className={`rounded-lg p-4 ${dark ? "bg-ink text-paper" : "bg-paper border border-ink/10"}`}>
    <Icon size={16} className={dark ? "text-mango" : "text-chili"} />
    <p className={`font-display text-2xl mt-2 ${dark ? "" : "text-ink"}`}>{value}</p>
    <p className={`text-xs ${dark ? "text-paper/50" : "text-ink/50"}`}>{label}</p>
  </div>
);

/* ---------------- Overview ---------------- */
const Overview = () => {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    api
      .get("/admin/stats")
      .then((res) => setStats(res.data))
      .catch(() => toast.error("Couldn't load stats"));
  }, []);

  if (!stats) return <p className="text-ink/50 text-sm">Loading...</p>;

  const maxOrders = Math.max(1, ...stats.daily.map((d) => d.orders));

  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <StatCard icon={Wallet} label="Revenue (delivered)" value={`Rs. ${stats.revenue}`} dark />
        <StatCard icon={ShoppingBag} label="Orders" value={stats.counts.orders} />
        <StatCard icon={Users} label="Customers" value={stats.counts.customers} />
        <StatCard icon={Store} label="Restaurants" value={stats.counts.restaurants} />
        <StatCard icon={Bike} label="Riders" value={stats.counts.riders} />
      </div>

      {stats.counts.pendingRestaurants > 0 && (
        <p className="mt-4 bg-mango/15 text-ink text-sm rounded-md p-3">
          {stats.counts.pendingRestaurants} restaurant(s) waiting for approval. Open the Restaurants tab.
        </p>
      )}

      <div className="grid md:grid-cols-3 gap-6 mt-8">
        <div className="md:col-span-2 bg-paper border border-ink/10 rounded-lg p-5">
          <p className="font-medium text-ink text-sm">Orders, last 7 days</p>
          <div className="flex items-end gap-3 h-40 mt-4">
            {stats.daily.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center justify-end h-full">
                <span className="text-[11px] text-ink/60 mb-1">{d.orders}</span>
                <div
                  className="w-full bg-chili rounded-t"
                  style={{ height: `${(d.orders / maxOrders) * 100}%`, minHeight: d.orders ? 4 : 2 }}
                  title={`Rs. ${d.revenue} delivered`}
                />
                <span className="text-[10px] text-ink/40 mt-1.5">{d.date.slice(5)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-paper border border-ink/10 rounded-lg p-5">
          <p className="font-medium text-ink text-sm">Orders by status</p>
          <ul className="mt-3 space-y-2">
            {stats.byStatus.length === 0 && <li className="text-xs text-ink/40">No orders yet</li>}
            {stats.byStatus.map((s) => (
              <li key={s.status} className="flex justify-between text-sm">
                <span className="capitalize text-ink/70">{s.status}</span>
                <span className="font-medium text-ink">{s.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Users ---------------- */
const UsersTab = () => {
  const [users, setUsers] = useState([]);
  const [role, setRole] = useState("");
  const [search, setSearch] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await api.get("/admin/users", { params: { role, search } });
      setUsers(res.data.users);
    } catch {
      toast.error("Couldn't load users");
    }
  }, [role, search]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const toggle = async (u) => {
    try {
      await api.put(`/admin/users/${u._id}/status`, { isActive: u.isActive === false });
      load();
    } catch (err) {
      toast.error(errMsg(err, "Couldn't update user"));
    }
  };

  return (
    <div>
      <div className="flex gap-3 flex-wrap">
        <input
          className={`${inputClass} max-w-xs`}
          placeholder="Search name or email"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className={`${inputClass} max-w-[160px]`} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value="">All roles</option>
          <option value="customer">Customers</option>
          <option value="restaurant">Restaurants</option>
          <option value="rider">Riders</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="mt-4 bg-paper border border-ink/10 rounded-lg divide-y divide-ink/10">
        {users.map((u) => (
          <div key={u._id} className="flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink truncate">{u.name}</p>
              <p className="text-xs text-ink/50 truncate">
                {u.email} · <span className="capitalize">{u.role}</span>
              </p>
            </div>
            {u.role !== "admin" && (
              <button
                onClick={() => toggle(u)}
                className={`text-xs px-3 py-1.5 rounded-md ${
                  u.isActive === false ? "bg-basil text-paper" : "border border-ink/15 text-ink/70"
                }`}
              >
                {u.isActive === false ? "Activate" : "Deactivate"}
              </button>
            )}
          </div>
        ))}
        {users.length === 0 && <p className="p-4 text-sm text-ink/50">No users found</p>}
      </div>
    </div>
  );
};

/* ---------------- Restaurants ---------------- */
const RestaurantsTab = () => {
  const [items, setItems] = useState([]);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/admin/restaurants");
      setItems(res.data.restaurants);
    } catch {
      toast.error("Couldn't load restaurants");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setApproval = async (r, isApproved) => {
    try {
      await api.put(`/admin/restaurants/${r._id}/approval`, { isApproved });
      toast.success(isApproved ? "Restaurant approved" : "Restaurant suspended");
      load();
    } catch (err) {
      toast.error(errMsg(err, "Couldn't update restaurant"));
    }
  };

  return (
    <div className="bg-paper border border-ink/10 rounded-lg divide-y divide-ink/10">
      {items.map((r) => (
        <div key={r._id} className="flex items-center justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">{r.name}</p>
            <p className="text-xs text-ink/50 truncate">
              {r.address} · owner: {r.owner?.name} ({r.owner?.email})
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`text-xs px-2 py-0.5 rounded-full ${
                r.isApproved ? "bg-basil/20 text-basil" : "bg-mango/20 text-mango"
              }`}
            >
              {r.isApproved ? "Approved" : "Pending"}
            </span>
            <button
              onClick={() => setApproval(r, !r.isApproved)}
              className={`text-xs px-3 py-1.5 rounded-md ${
                r.isApproved ? "border border-ink/15 text-ink/70" : "bg-basil text-paper"
              }`}
            >
              {r.isApproved ? "Suspend" : "Approve"}
            </button>
          </div>
        </div>
      ))}
      {items.length === 0 && <p className="p-4 text-sm text-ink/50">No restaurants yet</p>}
    </div>
  );
};

/* ---------------- Foods ---------------- */
const FoodsTab = () => {
  const [foods, setFoods] = useState([]);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/admin/foods");
      setFoods(res.data.foods);
    } catch {
      toast.error("Couldn't load foods");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const remove = async (f) => {
    if (!window.confirm(`Delete "${f.name}"?`)) return;
    try {
      await api.delete(`/admin/foods/${f._id}`);
      toast.success("Food deleted");
      load();
    } catch (err) {
      toast.error(errMsg(err, "Couldn't delete food"));
    }
  };

  return (
    <div className="bg-paper border border-ink/10 rounded-lg divide-y divide-ink/10">
      {foods.map((f) => (
        <div key={f._id} className="flex items-center justify-between gap-3 p-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-ink truncate">{f.name}</p>
            <p className="text-xs text-ink/50 truncate">
              {f.restaurant?.name || "—"} · {f.category} · Rs. {f.price}
            </p>
          </div>
          <button onClick={() => remove(f)} className="text-ink/30 hover:text-chili">
            <Trash2 size={15} />
          </button>
        </div>
      ))}
      {foods.length === 0 && <p className="p-4 text-sm text-ink/50">No foods yet</p>}
    </div>
  );
};

/* ---------------- Orders ---------------- */
const OrdersTab = () => {
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    api
      .get("/admin/orders", { params: status ? { status } : {} })
      .then((res) => setOrders(res.data.orders))
      .catch(() => toast.error("Couldn't load orders"));
  }, [status]);

  return (
    <div>
      <select className={`${inputClass} max-w-[200px]`} value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="">All statuses</option>
        {["placed", "accepted", "preparing", "ready", "pickedUp", "delivered", "rejected", "cancelled"].map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>

      <div className="mt-4 bg-paper border border-ink/10 rounded-lg divide-y divide-ink/10">
        {orders.map((o) => (
          <div key={o._id} className="flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink truncate">
                {o.restaurant?.name} → {o.customer?.name}
              </p>
              <p className="text-xs text-ink/50">
                {new Date(o.createdAt).toLocaleString()}
                {o.rider && ` · rider: ${o.rider.name}`}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-medium text-ink">Rs. {o.totalPrice}</p>
              <p className="text-xs capitalize text-ink/50">{o.status}</p>
            </div>
          </div>
        ))}
        {orders.length === 0 && <p className="p-4 text-sm text-ink/50">No orders found</p>}
      </div>
    </div>
  );
};

/* ---------------- Coupons ---------------- */
const emptyCoupon = {
  code: "",
  discountType: "percent",
  value: "",
  minOrder: "",
  maxDiscount: "",
  usageLimit: "",
  expiresAt: "",
};

const CouponsTab = () => {
  const [coupons, setCoupons] = useState([]);
  const [form, setForm] = useState(emptyCoupon);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get("/admin/coupons");
      setCoupons(res.data.coupons);
    } catch {
      toast.error("Couldn't load coupons");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (e) => setForm((p) => ({ ...p, [e.target.name]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post("/admin/coupons", form);
      toast.success("Coupon created");
      setForm(emptyCoupon);
      load();
    } catch (err) {
      toast.error(errMsg(err, "Couldn't create coupon"));
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (c) => {
    try {
      await api.put(`/admin/coupons/${c._id}`, { isActive: !c.isActive });
      load();
    } catch {
      toast.error("Couldn't update coupon");
    }
  };

  const remove = async (c) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    try {
      await api.delete(`/admin/coupons/${c._id}`);
      load();
    } catch {
      toast.error("Couldn't delete coupon");
    }
  };

  return (
    <div>
      <form onSubmit={create} className="bg-paper border border-ink/10 rounded-lg p-5 grid sm:grid-cols-3 gap-3">
        <input name="code" value={form.code} onChange={handleChange} placeholder="Code (WELCOME50)" className={inputClass} required />
        <select name="discountType" value={form.discountType} onChange={handleChange} className={inputClass}>
          <option value="percent">Percent (%)</option>
          <option value="flat">Flat (Rs.)</option>
        </select>
        <input name="value" type="number" min="1" value={form.value} onChange={handleChange} placeholder="Value" className={inputClass} required />
        <input name="minOrder" type="number" min="0" value={form.minOrder} onChange={handleChange} placeholder="Min order (Rs.)" className={inputClass} />
        <input name="maxDiscount" type="number" min="0" value={form.maxDiscount} onChange={handleChange} placeholder="Max discount (percent only)" className={inputClass} />
        <input name="usageLimit" type="number" min="0" value={form.usageLimit} onChange={handleChange} placeholder="Usage limit (0 = unlimited)" className={inputClass} />
        <div className="sm:col-span-2">
          <label className="text-xs text-ink/50">Expires on (optional)</label>
          <input name="expiresAt" type="date" value={form.expiresAt} onChange={handleChange} className={inputClass} />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="self-end bg-chili hover:bg-chili-dark text-paper text-sm px-4 py-2 rounded-md disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create coupon"}
        </button>
      </form>

      <div className="mt-4 bg-paper border border-ink/10 rounded-lg divide-y">
        {coupons.map((c) => (
          <div key={c._id} className="flex items-center justify-between gap-3 p-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-ink font-mono">{c.code}</p>
              <p className="text-xs text-ink/50">
                {c.discountType === "percent" ? `${c.value}% off` : `Rs. ${c.value} off`}
                {c.minOrder > 0 && ` · min Rs. ${c.minOrder}`}
                {c.maxDiscount > 0 && ` · max Rs. ${c.maxDiscount}`}
                {` · used ${c.usedCount}${c.usageLimit ? `/${c.usageLimit}` : ""}`}
                {c.expiresAt && ` · expires ${new Date(c.expiresAt).toLocaleDateString()}`}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => toggle(c)}
                className={`text-xs px-3 py-1.5 rounded-md ${
                  c.isActive ? "bg-basil/20 text-basil" : "border border-ink/15 text-ink/50"
                }`}
              >
                {c.isActive ? "Active" : "Inactive"}
              </button>
              <button onClick={() => remove(c)} className="text-ink/30 hover:text-chili">
                <Trash2 size={15} />
              </button>
            </div>
          </div>
        ))}
        {coupons.length === 0 && <p className="p-4 text-sm text-ink/50">No coupons yet</p>}
      </div>
    </div>
  );
};

/* ---------------- Page ---------------- */
const AdminDashboard = () => {
  const [tab, setTab] = useState("overview");

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="font-display text-3xl text-ink">Admin dashboard</h1>

      <div className="flex gap-2 mt-6 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`text-sm px-4 py-1.5 rounded-full whitespace-nowrap transition-colors ${
              tab === t.key ? "bg-ink text-paper" : "border border-ink/15 text-ink/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-6">
        {tab === "overview" && <Overview />}
        {tab === "users" && <UsersTab />}
        {tab === "restaurants" && <RestaurantsTab />}
        {tab === "foods" && <FoodsTab />}
        {tab === "orders" && <OrdersTab />}
        {tab === "coupons" && <CouponsTab />}
      </div>
    </div>
  );
};

export default AdminDashboard;
