import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import toast from "react-hot-toast";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Truck,
  ShieldCheck,
  Clock,
} from "lucide-react";

const perks = [
  { icon: Truck, title: "Track live", desc: "See your rider on the map" },
  { icon: ShieldCheck, title: "Secure login", desc: "Your data stays protected" },
  { icon: Clock, title: "Fast reorder", desc: "Your past orders, one tap away" },
];

const Login = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    try {
      const user = await login(data);
      if (user.role === "restaurant") navigate("/restaurant/dashboard");
      else if (user.role === "rider") navigate("/rider/dashboard");
      else if (user.role === "admin") navigate("/admin/dashboard");
      else navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <div className="min-h-screen bg-paper-dim py-10 px-4">
      <div className="max-w-4xl mx-auto grid md:grid-cols-[1fr_1.3fr] gap-6">
        {/* LEFT — promo panel */}
        <div className="flex flex-col gap-4">
          <div className="relative rounded-lg overflow-hidden h-48 bg-gradient-to-br from-ink to-ink-soft flex items-end p-5">
            <p className="font-display text-2xl text-paper leading-tight">
              Good to see you again.
            </p>
          </div>

          <div className="bg-paper border border-ink/10 rounded-lg p-5 space-y-4">
            {perks.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="flex gap-3 items-start">
                <Icon className="text-chili shrink-0 mt-0.5" size={18} />
                <div>
                  <p className="text-ink text-sm font-medium leading-tight">{title}</p>
                  <p className="text-ink/50 text-xs mt-0.5">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT — form panel */}
        <div className="bg-paper rounded-lg p-8 shadow-xl">
          <p className="text-xs font-medium text-chili">LOG IN</p>
          <h1 className="font-display text-3xl mt-1">Welcome back</h1>
          <p className="text-ink/60 text-sm mt-1">Log in to track your order.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-medium text-ink/70">Email</label>
              <div className="flex items-center border border-ink/15 rounded-md px-3 mt-1 transition-colors">
                <Mail size={16} className="text-ink/40" />
                <input
                  {...register("email", { required: "Email is required" })}
                  placeholder="you@example.com"
                  className="w-full bg-transparent py-2.5 px-2 outline-none text-sm"
                />
              </div>
              {errors.email && <p className="text-chili text-xs mt-1">{errors.email.message}</p>}
            </div>

            <div>
              <label className="text-xs font-medium text-ink/70">Password</label>
              <div className="flex items-center border rounded-md px-3 mt-1 focus-within:border-chili transition-colors">
                <Lock size={16} className="text-ink/40" />
                <input
                  type={showPassword ? "text" : "password"}
                  {...register("password", { required: "Password is required" })}
                  placeholder="••••••••"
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
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full bg-chili hover:bg-chili-dark text-paper font-medium py-3 rounded-md transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              {isSubmitting ? "Logging in..." : "Log in"}
              {!isSubmitting && <ArrowRight size={16} />}
            </button>

            <div className="flex items-center gap-3 pt-1">
              <div className="flex-1 h-px bg-ink/10" />
              <span className="text-xs text-ink/40">OR</span>
              <div className="flex-1 h-px bg-ink/10" />
            </div>

            <button
              type="button"
              disabled
              title="Coming soon"
              className="w-full border border-ink/10 text-ink/30 py-2.5 rounded-md text-sm cursor-not-allowed"
            >
              Continue with Google — coming soon
            </button>

            <p className="text-center text-sm text-ink/60 pt-1">
              New here?{" "}
              <Link to="/register" className="text-chili font-medium">
                Create an account
              </Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;
