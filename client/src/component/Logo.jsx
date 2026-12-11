import { Link } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";

const Logo = ({ to = "/", dark = false, size = "md" }) => (
  <Link to={to} className="flex items-center gap-2">
    <span
      className={`flex items-center justify-center rounded-lg bg-chili ${
        size === "lg" ? "w-10 h-10" : "w-8 h-8"
      }`}
    >
      <UtensilsCrossed size={size === "lg" ? 20 : 16} className="text-paper" />
    </span>
    <span className={`font-display font-semibold ${size === "lg" ? "text-2xl" : "text-xl"} ${dark ? "text-paper" : "text-ink"}`}>
      QuickBite
    </span>
  </Link>
);

export default Logo;
