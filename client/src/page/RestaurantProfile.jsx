import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Clock, ImagePlus, X, Save, CircleDashed, CheckCircle2, ShieldCheck, Power } from "lucide-react";
import api from "../service/api.js";
import { compressImage } from "../util/compressImage.js";
import LocationPicker from "../component/LocationPicker.jsx";
import RestaurantCard from "../component/RestaurantCard.jsx";
import PageHeader from "../component/PageHeader.jsx";
import PageLoader from "../component/PageLoader.jsx";
import { restaurantIcon, DEFAULT_CENTER } from "../component/mapIcons.js";
import toast from "react-hot-toast";

const emptyForm = { name: "", description: "", address: "", cuisine: "", lat: "", lng: "", isOpen: true };
const CUISINES = ["Momo", "Nepali", "Pizza", "Burgers", "Coffee", "Thakali", "Sekuwa", "Desserts", "Pasta", "Noodles", "Indian", "Cafe"];

const inputClass =
  "w-full border border-ink/20 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-chili focus:ring-2 focus:ring-chili/15 transition bg-paper";

const Section = ({ step, title, hint, children }) => (
  <section className="bg-paper border border-ink/10 rounded-2xl p-5 sm:p-6">
    <div className="flex items-start gap-3 mb-5">
      <span className="font-mono text-[11px] w-7 h-7 rounded-lg bg-ink text-paper flex items-center justify-center shrink-0">{step}</span>
      <div>
        <h2 className="font-display text-xl text-ink leading-tight">{title}</h2>
        {hint && <p className="text-xs text-ink/55 mt-0.5">{hint}</p>}
      </div>
    </div>
    {children}
  </section>
);

const Label = ({ children }) => <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink/60 mb-1.5">{children}</label>;

const RestaurantProfile = () => {
  const navigate = useNavigate();
  const fileRef = useRef(null);
  const [restaurant, setRestaurant] = useState(null); // null = not created yet
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get("/restaurants/my/profile");
        const r = res.data.restaurant;
        setRestaurant(r);
        setForm({
          name: r.name,
          description: r.description || "",
          address: r.address,
          cuisine: (r.cuisine || []).join(", "),
          lat: r.location.lat,
          lng: r.location.lng,
          isOpen: r.isOpen,
        });
      } catch (err) {
        // 404 just means "no restaurant yet", so show the create form
        if (err.response?.status !== 404) toast.error("Couldn't load profile");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!imageFile) return;
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));
  const handleChange = (e) => set({ [e.target.name]: e.target.value });

  const cuisines = useMemo(() => form.cuisine.split(",").map((c) => c.trim()).filter(Boolean), [form.cuisine]);
  const toggleCuisine = (c) => {
    const has = cuisines.some((x) => x.toLowerCase() === c.toLowerCase());
    set({ cuisine: (has ? cuisines.filter((x) => x.toLowerCase() !== c.toLowerCase()) : [...cuisines, c]).join(", ") });
  };

  const hasLocation = form.lat !== "" && form.lng !== "";
  const photo = preview || restaurant?.image || "";

  const checklist = [
    ["Name", !!form.name.trim()],
    ["Address", !!form.address.trim()],
    ["Map pin", hasLocation],
    ["Cuisines", cuisines.length > 0],
    ["Cover photo", !!photo],
    ["Approved by admin", !!restaurant?.isApproved],
  ];
  const done = checklist.filter(([, ok]) => ok).length;

  const pickFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please choose a JPG, PNG or WebP photo");
      e.target.value = "";
      return;
    }
    setImageFile(file);
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();

    if (!form.name.trim() || !form.address.trim()) return toast.error("Name and address are required");
    if (!hasLocation) return toast.error("Please set your restaurant location on the map");

    const data = new FormData();
    data.append("name", form.name);
    data.append("description", form.description);
    data.append("address", form.address);
    data.append("cuisine", form.cuisine);
    data.append("lat", form.lat);
    data.append("lng", form.lng);
    data.append("isOpen", String(form.isOpen));
    if (imageFile) data.append("image", await compressImage(imageFile));

    setSaving(true);
    try {
      if (restaurant) {
        const res = await api.put(`/restaurants/${restaurant._id}`, data);
        setRestaurant(res.data.restaurant);
        toast.success("Profile updated");
      } else {
        const res = await api.post("/restaurants", data);
        setRestaurant(res.data.restaurant);
        toast.success("Restaurant created! Now add your menu.");
        navigate("/restaurant/menu");
      }
      setImageFile(null);
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      toast.error(apiErrors?.[0]?.msg || err.response?.data?.message || "Couldn't save restaurant");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <PageLoader />;

  const previewRestaurant = {
    _id: restaurant?._id || "preview",
    name: form.name || "Your restaurant",
    cuisine: cuisines,
    address: form.address || "Your address",
    rating: restaurant?.rating || 0,
    isOpen: form.isOpen,
    image: photo,
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-6xl mx-auto">
      <PageHeader
        eyebrow={restaurant ? "Settings / Restaurant" : "Setup / Restaurant"}
        title={restaurant ? "Restaurant profile" : "Set up your restaurant"}
        subtitle="This is exactly what customers see. Changes on the right update as you type."
      >
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 bg-chili hover:bg-chili-dark text-paper text-sm font-medium px-5 py-2.5 rounded-full transition-colors disabled:opacity-50"
        >
          <Save size={15} /> {saving ? "Saving..." : restaurant ? "Save changes" : "Create restaurant"}
        </button>
      </PageHeader>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 mt-6 items-start">
        {/* LEFT: form */}
        <div className="space-y-5">
          <Section step="01" title="Brand" hint="Name, cover photo and what you serve">
            <div className="grid sm:grid-cols-[200px_1fr] gap-5">
              <div>
                <Label>Cover photo</Label>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="relative w-full aspect-[4/3] rounded-xl border-2 border-dashed border-ink/25 hover:border-chili/60 overflow-hidden flex flex-col items-center justify-center text-ink/55 text-xs gap-2 transition-colors"
                >
                  {photo ? (
                    <img src={photo} alt="Cover" className="absolute inset-0 w-full h-full object-cover" />
                  ) : (
                    <>
                      <ImagePlus size={26} /> Add a photo
                    </>
                  )}
                </button>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="hidden" />
                <p className="text-[11px] text-ink/50 mt-1.5">JPG, PNG or WebP. Resized automatically.</p>
              </div>

              <div className="space-y-4">
                <div>
                  <Label>Restaurant name *</Label>
                  <input name="name" value={form.name} onChange={handleChange} placeholder="Moonrise Foodland" className={inputClass} />
                </div>
                <div>
                  <Label>Description</Label>
                  <textarea name="description" value={form.description} onChange={handleChange} rows={3} placeholder="What makes your food special?" className={`${inputClass} resize-none`} />
                </div>
              </div>
            </div>

            <div className="mt-5">
              <Label>Cuisines (tap to add)</Label>
              <div className="flex flex-wrap gap-2">
                {[...new Set([...CUISINES, ...cuisines])].map((c) => {
                  const on = cuisines.some((x) => x.toLowerCase() === c.toLowerCase());
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggleCuisine(c)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-colors flex items-center gap-1 ${
                        on ? "bg-ink text-paper border-ink" : "border-ink/25 text-ink/75 hover:border-ink/50"
                      }`}
                    >
                      {on && <Check size={11} />} {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </Section>

          <Section step="02" title="Location" hint="Riders and live ETAs use this exact point">
            <div className="mb-4">
              <Label>Address *</Label>
              <input name="address" value={form.address} onChange={handleChange} placeholder="Birtamode Road, Chandragadhi, Bhadrapur" className={inputClass} />
            </div>
            <LocationPicker
              value={hasLocation ? { lat: Number(form.lat), lng: Number(form.lng) } : DEFAULT_CENTER}
              onChange={({ lat, lng }) => set({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) })}
              auto={!restaurant}
              icon={restaurantIcon}
              hint="Tap the map or drag the pin onto your restaurant entrance."
            />
            <div className="grid grid-cols-2 gap-3 mt-4">
              <div>
                <Label>Latitude</Label>
                <input name="lat" type="number" step="any" value={form.lat} onChange={handleChange} className={`${inputClass} font-mono`} />
              </div>
              <div>
                <Label>Longitude</Label>
                <input name="lng" type="number" step="any" value={form.lng} onChange={handleChange} className={`${inputClass} font-mono`} />
              </div>
            </div>
          </Section>

          {restaurant && (
            <Section step="03" title="Availability" hint="Closed restaurants are hidden from customers">
              <button
                type="button"
                onClick={() => set({ isOpen: !form.isOpen })}
                className={`w-full flex items-center justify-between gap-4 rounded-xl border px-4 py-3 transition-colors ${
                  form.isOpen ? "border-basil/50 bg-basil/10" : "border-ink/20 bg-paper"
                }`}
              >
                <span className="flex items-center gap-3 text-left">
                  <Power size={18} className={form.isOpen ? "text-basil" : "text-ink/50"} />
                  <span>
                    <span className="block text-sm font-medium text-ink">{form.isOpen ? "Open for orders" : "Closed"}</span>
                    <span className="block text-xs text-ink/60">{form.isOpen ? "Customers can order right now." : "No new orders will arrive."}</span>
                  </span>
                </span>
                <span className={`w-11 h-6 rounded-full p-0.5 transition-colors ${form.isOpen ? "bg-basil" : "bg-ink/25"}`}>
                  <span className={`block w-5 h-5 rounded-full bg-white transition-transform ${form.isOpen ? "translate-x-5" : ""}`} />
                </span>
              </button>
            </Section>
          )}
        </div>

        {/* RIGHT: preview + checklist */}
        <aside className="space-y-5 lg:sticky lg:top-24">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/60 mb-2">Live preview</p>
            <div className="pointer-events-none">
              <RestaurantCard restaurant={previewRestaurant} />
            </div>
          </div>

          <div className="bg-paper border border-ink/10 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <p className="font-medium text-ink text-sm">Setup progress</p>
              <span className="font-mono text-xs text-ink/60">{done}/{checklist.length}</span>
            </div>
            <div className="h-1.5 rounded-full mt-3 overflow-hidden" style={{ background: "rgb(20 17 15 / .12)" }}>
              <div className="h-full bg-chili transition-all" style={{ width: `${(done / checklist.length) * 100}%` }} />
            </div>
            <ul className="mt-4 space-y-2.5">
              {checklist.map(([label, ok]) => (
                <li key={label} className="flex items-center gap-2.5 text-sm">
                  {ok ? <CheckCircle2 size={16} className="text-basil" /> : <CircleDashed size={16} className="text-ink/35" />}
                  <span className={ok ? "text-ink" : "text-ink/65"}>{label}</span>
                </li>
              ))}
            </ul>
          </div>

          {restaurant && (
            <div className={`rounded-2xl p-4 flex items-start gap-3 text-sm ${restaurant.isApproved ? "bg-basil/12 text-ink" : "bg-mango/20 text-ink"}`}>
              {restaurant.isApproved ? <ShieldCheck size={18} className="text-basil mt-0.5 shrink-0" /> : <Clock size={18} className="text-[#a16207] mt-0.5 shrink-0" />}
              <p>
                {restaurant.isApproved
                  ? "Approved. Your restaurant is visible to customers."
                  : "Awaiting admin approval. Customers can't see your restaurant until it's approved."}
              </p>
            </div>
          )}

          {imageFile && (
            <button type="button" onClick={() => { setImageFile(null); setPreview(""); if (fileRef.current) fileRef.current.value = ""; }} className="flex items-center gap-1.5 text-xs text-ink/70">
              <X size={13} /> Discard the new photo
            </button>
          )}
        </aside>
      </div>
    </form>
  );
};

export default RestaurantProfile;