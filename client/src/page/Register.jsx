import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import toast from "react-hot-toast";
import {
  User,
  Phone,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Truck,
  ShieldCheck,
  CreditCard,
  Headphones,
  Store,
  Bike,
  UtensilsCrossed,
} from "lucide-react";

const roleOptions = [
  { value: "customer", label: "Customer", icon: User },
  { value: "restaurant", label: "Restaurant", icon: Store },
  { value: "rider", label: "Rider", icon: Bike },
];

const perks = [
  { icon: Truck, title: "Live GPS tracking", desc: "Watch your rider in real time" },
  { icon: ShieldCheck, title: "Verified kitchens", desc: "Every restaurant is reviewed" },
  { icon: CreditCard, title: "Flexible payment", desc: "Cash or online, your choice" },
  { icon: Headphones, title: "Always-on support", desc: "Help whenever you need it" },
];

// Simple password strength check — not security logic, just UX feedback
const getPasswordStrength = (password = "") => {
  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[0-9]/.test(password) && /[^a-zA-Z0-9]/.test(password)) score++;

  if (score <= 1) return { label: "Minimal", color: "bg-chili", width: "33%" };
  if (score === 2) return { label: "Fair", color: "bg-mango", width: "66%" };
  return { label: "Strong", color: "bg-basil", width: "100%" };
};

const Register = () => {
  const { register: registerUser } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm({ defaultValues: { role: "customer" } });

  const selectedRole = watch("role");
  const passwordValue = watch("password");
  const strength = getPasswordStrength(passwordValue);

  const onSubmit = async (data) => {
    try {
      const user = await registerUser(data);
      if (user.role === "restaurant") navigate("/restaurant/dashboard");
      else if (user.role === "rider") navigate("/rider/dashboard");
      else navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="min-h-screen bg-paper-dim py-10 px-4">
      <div className="max-w-5xl mx-auto grid md:grid-cols-[1fr_1.3fr] gap-6">
        {/* LEFT — promo panel */}
        <div className="flex flex-col gap-4">
          <div className="relative rounded-lg overflow-hidden h-56 bg-gradient-to-br from-chili to-mango flex items-end p-5">
            <span className="absolute top-4 left-4 bg-paper/90 text-ink text-xs font-medium px-3 py-1 rounded-full">
              New here? Start free
            </span>
            <UtensilsCrossed className="absolute top-6 right-6 text-paper/30" size={64} />
            <p className="font-display text-2xl text-paper leading-tight">
              Your city's best kitchens, delivered hot.
            </p>
          </div>

          <div className="bg-ink rounded-lg p-5 grid grid-cols-2 gap-4">
            {perks.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-2.5">
                <Icon className="text-mango shrink-0 mt-0.5" size={18} />
                <div>
                  <p className="text-paper text-sm font-medium leading-tight">{title}</p>
                  <p className="text-paper/50 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-paper border border-ink/10 rounded-lg p-4 flex items-center gap-3">
            <div className="flex -space-x-2">
              {["bg-chili", "bg-mango", "bg-basil"].map((c, i) => (
                <div
                  key={i}
                  className={`w-8 h-8 rounded-full ${c} border-2 border-paper flex items-center justify-center text-paper text-xs font-medium`}
                >
                  {["A", "R", "M"][i]}
                </div>
              ))}
            </div>
            <p className="text-sm text-ink/70">
              Join hungry customers ordering right now
            </p>
          </div>
        </div>

        {/* RIGHT — form panel */}
        <div className="bg-paper rounded-lg p-8 shadow-xl">
          <p className="text-xs font-medium text-chili">SIGN UP</p>
          <h1 className="font-display text-3xl mt-1">Create your account</h1>
          <p className="text-ink/60 text-sm mt-1">Takes less than a minute.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            {/* Role tabs */}
            <div className="flex gap-2">
              {roleOptions.map(({ value, label, icon: Icon }) => (
                <label
                  key={value}
                  className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-md border cursor-pointer text-sm transition-colors ${
                    selectedRole === value
                      ? "bg-ink text-paper border-ink"
                      : "border-ink/15 text-ink/60 hover:border-ink/30"
                  }`}
                >
                  <input type="radio" value={value} {...register("role")} className="hidden" />
                  <Icon size={16} />
                  {label}
                </label>
              ))}
            </div>

            {/* Full name */}
            <div>
              <label className="text-xs font-medium text-ink/70">Full name</label>
              <div className="flex items-center border border-ink/15 rounded-md px-3 mt-1 focus-within:border-chili transition-colors">
                <User size={16} className="text-ink/40" />
                <input
                  {...register("name", { required: "Name is required" })}
                  placeholder="e.g. Aarav Sharma"
                  className="w-full bg-transparent py-2.5 px-2 outline-none text-sm"
                />
              </div>
              {errors.name && <p className="text-chili text-xs mt-1">{errors.name.message}</p>}
            </div>

            {/* Email + Phone */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-ink/70">Email</label>
                <div className="flex items-center border border-ink/15 rounded-md px-3 mt-1 focus-within:border-chili transition-colors">
                  <Mail size={16} className="text-ink/40" />
                  <input
                    {...register("email", {
                      required: "Required",
                      pattern: { value: /^\S+@\S+\.\S+$/, message: "Invalid email" },
                    })}
                    placeholder="you@example.com"
                    className="w-full bg-transparent py-2.5 px-2 outline-none text-sm"
                  />
                </div>
                {errors.email && <p className="text-chili text-xs mt-1">{errors.email.message}</p>}
              </div>

              <div>
                <label className="text-xs font-medium text-ink/70">Phone</label>
                <div className="flex items-center border border-ink/15 rounded-md px-3 mt-1 focus-within:border-chili transition-colors">
                  <Phone size={16} className="text-ink/40" />
                  <input
                    {...register("phone", { required: "Required" })}
                    placeholder="98XXXXXXXX"
                    className="w-full bg-transparent py-2.5 px-2 outline-none text-sm"
                  />
                </div>
                {errors.phone && <p className="text-chili text-xs mt-1">{errors.phone.message}</p>}
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="text-xs font-medium text-ink/70">Password</label>
              <div className="flex items-center border border-ink/15 rounded-md px-3 mt-1 focus-within:border-chili transition-colors">
                <Lock size={16} className="text-ink/40" />
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password", {
                    required: "Required",
                    minLength: { value: 6, message: "Minimum 6 characters" },
                  })}
                  placeholder="At least 6 characters"
                  className="w-full bg-transparent py-2.5 px-2 outline-none text-sm"
                />
                <button type="button" onClick={() => setShowPassword((s) => !s)}>
                  {showPassword ? (
                    <EyeOff size={16} className="text-ink/40" />
                  ) : (
                    <Eye size={16} className="text-ink/40" />
                  )}
                </button>
              </div>
              {errors.password && <p className="text-chili text-xs mt-1">{errors.password.message}</p>}

              {passwordValue && (
                <div className="mt-2">
                  <div className="h-1 bg-ink/10 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${strength.color} transition-all`}
                      style={{ width: strength.width }}
                    />
                  </div>
                  <p className="text-xs text-ink/50 mt-1">Password strength: {strength.label}</p>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-chili hover:bg-chili-dark text-paper font-medium py-3 rounded-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              {isSubmitting ? "Creating account..." : "Create account"}
              {!isSubmitting && <ArrowRight size={16} />}
            </button>

            <div className="flex items-center gap-3 pt-1">
              <div className="flex-1 h-px bg-ink/10" />
              <span className="text-xs text-ink/40">OR</span>
              <div className="flex-1 h-px bg-ink/10" />
            </div>

            {/* Disabled — not wired up to a backend yet */}
            <button
              type="button"
              disabled
              title="Coming soon"
              className="w-full border border-ink/10 text-ink/30 py-2.5 rounded-md text-sm cursor-not-allowed"
            >
              Continue with Google — coming soon
            </button>

            <p className="text-center text-sm text-ink/60 pt-1">
              Already have an account?{" "}
              <Link to="/login" className="text-chili font-medium">
                Log in
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Register;
