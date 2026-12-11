import { useState, useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Plus, Pencil, Trash2, UtensilsCrossed, ImagePlus, X, Search, Layers, CheckCircle2, ImageOff } from "lucide-react";
import api from "../service/api.js";
import Photo from "../component/Photo.jsx";
import PageHeader from "../component/PageHeader.jsx";
import StatTile from "../component/StatTile.jsx";
import { compressImage } from "../util/compressImage.js";
import toast from "react-hot-toast";

const emptyForm = { name: "", price: "", category: "", description: "", isVeg: true };
const SUGGESTED = ["Momo", "Starters", "Mains", "Rice", "Noodles", "Pizza", "Burgers", "Snacks", "Coffee", "Tea", "Drinks", "Desserts"];

const inputClass =
  "w-full border border-ink/15 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-chili transition-colors bg-transparent";

const VegMark = ({ veg }) => (
  <span className={`inline-flex w-4 h-4 border-2 rounded-sm items-center justify-center shrink-0 ${veg ? "border-basil" : "border-chili"}`}>
    <span className={`w-1.5 h-1.5 rounded-full ${veg ? "bg-basil" : "bg-chili"}`} />
  </span>
);

const MenuManagement = () => {
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [noRestaurant, setNoRestaurant] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [imageFile, setImageFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");
  const [view, setView] = useState("all");
  const fileRef = useRef(null);

  const fetchFoods = async () => {
    try {
      const res = await api.get("/foods/my");
      setFoods(res.data.foods);
    } catch (err) {
      if (err.response?.status === 404) setNoRestaurant(true);
      else toast.error("Couldn't load menu");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFoods();
  }, []);

  // preview of the chosen photo
  useEffect(() => {
    if (!imageFile) return;
    const url = URL.createObjectURL(imageFile);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [imageFile]);

  const categories = useMemo(() => [...new Set([...foods.map((f) => f.category), ...SUGGESTED])], [foods]);
  const grouped = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = foods.filter(
      (f) =>
        (!q || `${f.name} ${f.category}`.toLowerCase().includes(q)) &&
        (view === "all" || (view === "hidden" && !f.isAvailable) || (view === "nophoto" && !f.image))
    );
    const map = new Map();
    list.forEach((f) => map.set(f.category, [...(map.get(f.category) || []), f]));
    return [...map.entries()];
  }, [foods, query, view]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setImageFile(null);
    setPreview("");
    setShowForm(true);
  };

  const openEditForm = (food) => {
    setEditingId(food._id);
    setForm({ name: food.name, price: food.price, category: food.category, description: food.description || "", isVeg: food.isVeg });
    setImageFile(null);
    setPreview(food.image || "");
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setImageFile(null);
    setPreview("");
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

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

  // keep the form open after adding so many dishes can be entered quickly
  const handleSubmit = async (e, addAnother = false) => {
    e.preventDefault();

    if (!form.name.trim() || !form.category.trim()) return toast.error("Name and category are required");
    if (form.price === "" || Number(form.price) < 0) return toast.error("Enter a valid price");

    const data = new FormData();
    data.append("name", form.name.trim());
    data.append("price", form.price);
    data.append("category", form.category.trim());
    data.append("description", form.description);
    data.append("isVeg", String(form.isVeg));
    if (imageFile) data.append("image", await compressImage(imageFile));

    setSaving(true);
    try {
      if (editingId) {
        await api.put(`/foods/${editingId}`, data);
        toast.success("Dish updated");
        closeForm();
      } else {
        await api.post("/foods", data);
        toast.success("Dish added");
        if (addAnother) {
          setForm({ ...emptyForm, category: form.category, isVeg: form.isVeg });
          setImageFile(null);
          setPreview("");
          if (fileRef.current) fileRef.current.value = "";
        } else closeForm();
      }
      fetchFoods();
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      toast.error(apiErrors?.[0]?.msg || err.response?.data?.message || "Couldn't save dish");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (food) => {
    try {
      await api.put(`/foods/${food._id}`, { isAvailable: !food.isAvailable });
      fetchFoods();
    } catch {
      toast.error("Couldn't update availability");
    }
  };

  const handleDelete = async (food) => {
    if (!window.confirm(`Delete "${food.name}"?`)) return;
    try {
      await api.delete(`/foods/${food._id}`);
      toast.success("Dish deleted");
      fetchFoods();
    } catch {
      toast.error("Couldn't delete dish");
    }
  };

  if (loading) return <div className="text-center py-20 text-ink/50">Loading menu...</div>;

  if (noRestaurant) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <UtensilsCrossed className="mx-auto text-ink/20" size={40} />
        <p className="text-ink mt-3 font-medium">Set up your restaurant first</p>
        <p className="text-ink/50 text-sm mt-1">You need a restaurant profile before adding dishes.</p>
        <Link to="/restaurant/profile" className="inline-block mt-5 bg-chili hover:bg-chili-dark text-paper text-sm px-5 py-2.5 rounded-full transition-colors">
          Create restaurant profile
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader eyebrow="Catalog / Menu" title="Your menu" subtitle="Customers see this exactly as you set it. Dishes with photos get far more orders.">
        {!showForm && (
          <button onClick={openAddForm} className="flex items-center gap-1.5 bg-chili hover:bg-chili-dark text-paper text-sm font-medium px-5 py-2.5 rounded-full transition-colors">
            <Plus size={15} /> Add dish
          </button>
        )}
      </PageHeader>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        <StatTile tone="dark" icon={UtensilsCrossed} label="Dishes" value={foods.length} hint="On your menu" />
        <StatTile icon={Layers} label="Categories" value={new Set(foods.map((f) => f.category)).size} />
        <StatTile icon={CheckCircle2} label="Available" value={foods.filter((f) => f.isAvailable).length} hint="Visible to customers" accent="text-basil" />
        <StatTile icon={ImageOff} label="No photo" value={foods.filter((f) => !f.image).length} hint="Add one to sell more" />
      </div>

      <div className="flex flex-wrap items-center gap-3 mt-5">
        <div className="flex items-center gap-2 bg-paper border border-ink/15 rounded-full px-4 flex-1 min-w-52 max-w-md">
          <Search size={15} className="text-ink/45" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search dishes or categories" className="w-full bg-transparent py-2 text-sm outline-none" />
        </div>
        {[
          ["all", "All"],
          ["nophoto", "No photo"],
          ["hidden", "Hidden"],
        ].map(([k, label]) => (
          <button key={k} onClick={() => setView(k)} className={`text-sm px-4 py-1.5 rounded-full ${view === k ? "bg-ink text-paper" : "bg-paper border border-ink/20 text-ink/75"}`}>
            {label}
          </button>
        ))}
      </div>

      {showForm && (
        <form onSubmit={(e) => handleSubmit(e, false)} className="bg-paper border border-ink/10 rounded-2xl p-5 sm:p-6 mt-6">
          <p className="font-display text-xl text-ink">{editingId ? "Edit dish" : "Add a new dish"}</p>

          <div className="grid sm:grid-cols-[180px_1fr] gap-6 mt-5">
            {/* photo */}
            <div>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative w-full aspect-square rounded-2xl border-2 border-dashed border-ink/20 hover:border-chili/60 overflow-hidden flex flex-col items-center justify-center text-ink/50 text-xs gap-2 transition-colors"
              >
                {preview ? (
                  <img src={preview} alt="Preview" className="absolute inset-0 w-full h-full object-cover" />
                ) : (
                  <>
                    <ImagePlus size={28} />
                    Add photo
                  </>
                )}
              </button>
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickFile} className="hidden" />
              {preview && (
                <button type="button" onClick={() => fileRef.current?.click()} className="text-xs text-chili mt-2">
                  Change photo
                </button>
              )}
              <p className="text-[11px] text-ink/40 mt-2">JPG, PNG or WebP. It is resized automatically.</p>
            </div>

            <div className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-ink/70">Dish name *</label>
                  <input name="name" value={form.name} onChange={handleChange} placeholder="Chicken momo" className={inputClass} />
                </div>
                <div>
                  <label className="text-xs font-medium text-ink/70">Price (Rs.) *</label>
                  <input name="price" type="number" min="0" value={form.price} onChange={handleChange} placeholder="220" className={inputClass} />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-ink/70">Category * (pick one or type your own)</label>
                <input name="category" list="menu-categories" value={form.category} onChange={handleChange} placeholder="Momo" className={inputClass} />
                <datalist id="menu-categories">
                  {categories.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="text-xs font-medium text-ink/70">Description</label>
                <textarea name="description" value={form.description} onChange={handleChange} rows={2} placeholder="Steamed dumplings with tomato achar" className={`${inputClass} resize-none`} />
              </div>

              <div className="flex gap-2">
                {[
                  [true, "Veg"],
                  [false, "Non-veg"],
                ].map(([v, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setForm((p) => ({ ...p, isVeg: v }))}
                    className={`flex items-center gap-2 text-sm px-4 py-1.5 rounded-full border transition-colors ${
                      form.isVeg === v ? "bg-ink text-paper border-ink" : "border-ink/15 text-ink/70"
                    }`}
                  >
                    <VegMark veg={v} /> {label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mt-6">
            <button type="submit" disabled={saving} className="bg-chili hover:bg-chili-dark text-paper text-sm px-6 py-2.5 rounded-full transition-colors disabled:opacity-50">
              {saving ? "Saving..." : editingId ? "Save changes" : "Add dish"}
            </button>
            {!editingId && (
              <button type="button" disabled={saving} onClick={(e) => handleSubmit(e, true)} className="border border-chili/40 text-chili text-sm px-6 py-2.5 rounded-full hover:bg-chili/5 disabled:opacity-50">
                Save and add another
              </button>
            )}
            <button type="button" onClick={closeForm} className="flex items-center gap-1 text-ink/60 text-sm px-4 py-2.5">
              <X size={14} /> Cancel
            </button>
          </div>
        </form>
      )}

      <div className="mt-6 space-y-8">
        {foods.length === 0 ? (
          <div className="text-center py-16 bg-paper border border-ink/10 rounded-2xl">
            <UtensilsCrossed className="mx-auto text-ink/20" size={40} />
            <p className="text-ink/60 mt-3">No dishes yet. Add your first one.</p>
            {!showForm && (
              <button onClick={openAddForm} className="mt-4 bg-chili text-paper text-sm px-5 py-2 rounded-full">
                Add dish
              </button>
            )}
          </div>
        ) : grouped.length === 0 ? (
          <p className="text-center text-ink/60 text-sm py-12 bg-paper border border-ink/10 rounded-2xl">No dishes match this search.</p>
        ) : (
          grouped.map(([category, items]) => (
            <section key={category}>
              <h2 className="font-display text-xl text-ink mb-3">
                {category} <span className="font-mono text-xs text-ink/55 bg-paper border border-ink/10 rounded-full px-2 py-0.5 ml-1 align-middle">{items.length}</span>
              </h2>
              <div className="space-y-3">
                {items.map((food) => (
                  <div key={food._id} className={`bg-paper border border-ink/10 rounded-2xl p-3 flex gap-3 items-center ${food.isAvailable ? "" : "opacity-60"}`}>
                    <Photo src={food.image} alt={food.name} label={food.name} className="w-16 h-16 rounded-xl shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <VegMark veg={food.isVeg} />
                        <p className="text-sm font-medium text-ink truncate">{food.name}</p>
                      </div>
                      <p className="font-mono text-xs text-ink/65 mt-0.5">
                        Rs. {food.price}
                        {!food.image && <span className="text-[#a16207]"> · no photo yet</span>}
                      </p>
                    </div>
                    <label className="flex items-center gap-1.5 text-xs text-ink/60 shrink-0">
                      <input type="checkbox" checked={food.isAvailable} onChange={() => handleToggleAvailable(food)} />
                      Available
                    </label>
                    <button onClick={() => openEditForm(food)} aria-label="Edit" className="text-ink/40 hover:text-ink p-1">
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(food)} aria-label="Delete" className="text-ink/30 hover:text-chili p-1">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </div>
  );
};

export default MenuManagement;