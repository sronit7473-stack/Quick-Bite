import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Mail, Phone, ShieldCheck, KeyRound, UserRound, Eye, EyeOff, LogOut, ClipboardList, UtensilsCrossed, Bike, Users, Package, Monitor } from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import PageHeader from "../component/PageHeader.jsx";
import api from "../service/api.js";
import toast from "react-hot-toast";

const inputClass =
  "w-full border border-ink/20 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-chili focus:ring-2 focus:ring-chili/15 transition bg-paper";
const Label = ({ children }) => <label className="block font-mono text-[10px] uppercase tracking-[0.14em] text-ink/60 mb-1.5">{children}</label>;

const shortcuts = {
  customer: [["/orders", "My orders", Package], ["/restaurants", "Browse food", UtensilsCrossed]],
  restaurant: [["/restaurant/orders", "Order board", ClipboardList], ["/restaurant/menu", "Menu", UtensilsCrossed]],
  rider: [["/rider/dashboard", "Deliveries", Bike]],
  admin: [["/admin/dashboard", "Platform", Users]],
};

// how strong is a password: 0-4
const strength = (pw = "") =>
  [pw.length >= 8, /[a-z]/.test(pw) && /[A-Z]/.test(pw), /\d/.test(pw), /[^A-Za-z0-9]/.test(pw)].filter(Boolean).length;
const strengthLabel = ["Too weak", "Weak", "Okay", "Good", "Strong"];
const strengthColor = ["bg-ink/20", "bg-chili", "bg-mango", "bg-basil", "bg-basil"];

const browserName = () => {
  const ua = navigator.userAgent;
  const b = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const os = /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Windows/.test(ua) ? "Windows" : /Mac/.test(ua) ? "macOS" : /Linux/.test(ua) ? "Linux" : "device";
  return `${b} on ${os}`;
};

const Profile = () => {
  const { user, updateUser, logout } = useAuth();
  const [tab, setTab] = useState("details");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [showPw, setShowPw] = useState(false);

  const profileForm = useForm({ defaultValues: { name: user?.name || "", phone: user?.phone || "" } });
  const passwordForm = useForm({ defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" } });

  const errMsg = (err, fallback) => err.response?.data?.errors?.[0]?.msg || err.response?.data?.message || fallback;

  const onSaveProfile = async (values) => {
    setSavingProfile(true);
    try {
      const res = await api.put("/auth/profile", values);
      updateUser(res.data.user);
      toast.success("Profile updated");
    } catch (err) {
      toast.error(errMsg(err, "Couldn't update profile"));
    } finally {
      setSavingProfile(false);
    }
  };

  const onChangePassword = async ({ currentPassword, newPassword }) => {
    setSavingPassword(true);
    try {
      await api.put("/auth/password", { currentPassword, newPassword });
      toast.success("Password changed");
      passwordForm.reset();
    } catch (err) {
      toast.error(errMsg(err, "Couldn't change password"));
    } finally {
      setSavingPassword(false);
    }
  };

  const pErrors = profileForm.formState.errors;
  const wErrors = passwordForm.formState.errors;
  const newPw = passwordForm.watch("newPassword");
  const score = strength(newPw);

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-0 py-6 md:py-0">
      <PageHeader eyebrow="Settings / Account" title="Your account" subtitle="Manage your personal details and keep your sign-in secure." />

      <div className="grid lg:grid-cols-[300px_1fr] gap-6 mt-6 items-start">
        {/* identity */}
        <aside className="space-y-5">
          <div className="bg-ink text-paper rounded-2xl p-6 relative overflow-hidden">
            <div className="absolute -top-16 -right-16 w-44 h-44 rounded-full bg-chili/30 blur-2xl" />
            <div className="relative">
              <span className="w-16 h-16 rounded-2xl bg-gradient-to-br from-mango to-chili text-ink font-display text-3xl flex items-center justify-center">
                {user?.name?.[0]?.toUpperCase()}
              </span>
              <p className="font-display text-2xl mt-4 leading-tight">{user?.name}</p>
              <span className="inline-flex items-center gap-1.5 mt-2 font-mono text-[10px] uppercase tracking-[0.14em] bg-paper/15 rounded-full px-2.5 py-1">
                <ShieldCheck size={11} className="text-mango" /> {user?.role}
              </span>

              <ul className="mt-5 space-y-2.5 text-sm text-paper/80">
                <li className="flex items-center gap-2.5 min-w-0"><Mail size={14} className="shrink-0 text-mango" /> <span className="truncate">{user?.email}</span></li>
                <li className="flex items-center gap-2.5"><Phone size={14} className="shrink-0 text-mango" /> <span className="font-mono">{user?.phone || "No phone added"}</span></li>
              </ul>
            </div>
          </div>

          <div className="bg-paper border border-ink/10 rounded-2xl p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/60">Quick links</p>
            <div className="mt-3 space-y-1.5">
              {(shortcuts[user?.role] || []).map(([to, label, Icon]) => (
                <Link key={to} to={to} className="flex items-center gap-3 text-sm text-ink px-3 py-2.5 rounded-lg hover:bg-paper-dim/70 transition-colors">
                  <Icon size={16} className="text-chili" /> {label}
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-paper border border-ink/10 rounded-2xl p-5">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/60">This session</p>
            <p className="flex items-center gap-2 text-sm text-ink mt-3"><Monitor size={15} className="text-ink/60" /> {browserName()}</p>
            <button onClick={logout} className="mt-4 w-full flex items-center justify-center gap-2 text-sm border border-ink/25 rounded-lg py-2.5 hover:border-chili hover:text-chili transition-colors">
              <LogOut size={14} /> Log out
            </button>
          </div>
        </aside>

        {/* forms */}
        <div>
          <div className="inline-flex bg-paper border border-ink/15 rounded-full p-0.5 text-sm">
            {[["details", "Personal details", UserRound], ["security", "Security", KeyRound]].map(([k, label, Icon]) => (
              <button
                key={k}
                onClick={() => setTab(k)}
                className={`flex items-center gap-2 px-4 py-2 rounded-full transition-colors ${tab === k ? "bg-ink text-paper" : "text-ink/70"}`}
              >
                <Icon size={14} /> {label}
              </button>
            ))}
          </div>

          {tab === "details" && (
            <form onSubmit={profileForm.handleSubmit(onSaveProfile)} className="bg-paper border border-ink/10 rounded-2xl p-6 mt-4 space-y-5">
              <div>
                <h2 className="font-display text-xl text-ink">Personal details</h2>
                <p className="text-xs text-ink/55 mt-0.5">Your name and phone are shown to riders and restaurants on your orders.</p>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>Full name</Label>
                  <input className={inputClass} {...profileForm.register("name", { required: "Name is required", minLength: { value: 2, message: "At least 2 characters" } })} />
                  {pErrors.name && <p className="text-chili text-xs mt-1">{pErrors.name.message}</p>}
                </div>
                <div>
                  <Label>Phone</Label>
                  <input className={`${inputClass} font-mono`} placeholder="98XXXXXXXX" {...profileForm.register("phone", { pattern: { value: /^[0-9+\-\s]{7,15}$/, message: "Enter a valid phone number" } })} />
                  {pErrors.phone && <p className="text-chili text-xs mt-1">{pErrors.phone.message}</p>}
                </div>
              </div>
              <div>
                <Label>Email (cannot be changed)</Label>
                <input className={`${inputClass} bg-paper-dim/50 text-ink/70`} value={user?.email || ""} disabled readOnly />
              </div>
              <button type="submit" disabled={savingProfile} className="bg-chili hover:bg-chili-dark text-paper text-sm font-medium px-6 py-2.5 rounded-full transition-colors disabled:opacity-50">
                {savingProfile ? "Saving..." : "Save changes"}
              </button>
            </form>
          )}

          {tab === "security" && (
            <form onSubmit={passwordForm.handleSubmit(onChangePassword)} className="bg-paper border border-ink/10 rounded-2xl p-6 mt-4 space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl text-ink">Change password</h2>
                  <p className="text-xs text-ink/55 mt-0.5">Use at least 8 characters with upper and lower case, a number and a symbol.</p>
                </div>
                <button type="button" onClick={() => setShowPw((v) => !v)} className="flex items-center gap-1.5 text-xs text-ink/70 shrink-0">
                  {showPw ? <EyeOff size={14} /> : <Eye size={14} />} {showPw ? "Hide" : "Show"}
                </button>
              </div>

              <div>
                <Label>Current password</Label>
                <input type={showPw ? "text" : "password"} className={inputClass} {...passwordForm.register("currentPassword", { required: "Current password is required" })} />
                {wErrors.currentPassword && <p className="text-chili text-xs mt-1">{wErrors.currentPassword.message}</p>}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label>New password</Label>
                  <input type={showPw ? "text" : "password"} className={inputClass} {...passwordForm.register("newPassword", { required: "New password is required", minLength: { value: 6, message: "At least 6 characters" } })} />
                  {wErrors.newPassword && <p className="text-chili text-xs mt-1">{wErrors.newPassword.message}</p>}
                </div>
                <div>
                  <Label>Confirm new password</Label>
                  <input type={showPw ? "text" : "password"} className={inputClass} {...passwordForm.register("confirmPassword", { validate: (v) => v === passwordForm.getValues("newPassword") || "Passwords don't match" })} />
                  {wErrors.confirmPassword && <p className="text-chili text-xs mt-1">{wErrors.confirmPassword.message}</p>}
                </div>
              </div>

              {newPw && (
                <div>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4].map((n) => (
                      <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= score ? strengthColor[score] : ""}`} style={n > score ? { background: "rgb(20 17 15 / .12)" } : undefined} />
                    ))}
                  </div>
                  <p className="font-mono text-[11px] text-ink/65 mt-1.5">Strength: {strengthLabel[score]}</p>
                </div>
              )}

              <button type="submit" disabled={savingPassword} className="bg-ink hover:bg-ink-soft text-paper text-sm font-medium px-6 py-2.5 rounded-full transition-colors disabled:opacity-50">
                {savingPassword ? "Updating..." : "Update password"}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;