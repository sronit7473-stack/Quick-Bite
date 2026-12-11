import { useState, useEffect } from "react";
import { Check, Store, ChefHat, Bike, Home, Receipt } from "lucide-react";

const stages = [
  { key: "placed", label: "Order placed", icon: Receipt, title: "Order sent", sub: "Waiting for the kitchen", eta: "30 min", rider: 0 },
  { key: "accepted", label: "Accepted", icon: Store, title: "Kitchen accepted", sub: "Chicken Momo × 2", eta: "27 min", rider: 0 },
  { key: "preparing", label: "Preparing", icon: ChefHat, title: "Being prepared", sub: "Fresh and hot", eta: "22 min", rider: 0.08 },
  { key: "pickedUp", label: "On the way", icon: Bike, title: "Rider is on the way", sub: "Bikash · 1.4 km away", eta: "9 min", rider: 0.6 },
  { key: "delivered", label: "Delivered", icon: Home, title: "Delivered. Enjoy!", sub: "Rate your meal", eta: "Done", rider: 1 },
];

// route the rider follows (restaurant -> home) as SVG path points
const route = [[70, 238], [70, 160], [190, 160], [190, 70], [290, 70]];
const lerpRoute = (t) => {
  const lens = route.slice(1).map((p, i) => Math.hypot(p[0] - route[i][0], p[1] - route[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let d = t * total;
  for (let i = 0; i < lens.length; i++) {
    if (d <= lens[i] || i === lens.length - 1) {
      const k = lens[i] ? Math.min(1, d / lens[i]) : 0;
      return [route[i][0] + (route[i + 1][0] - route[i][0]) * k, route[i][1] + (route[i + 1][1] - route[i][1]) * k];
    }
    d -= lens[i];
  }
  return route[0];
};

// Auto-playing demo of an order's life. Click a step to jump to it.
const LiveDemo = () => {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setTimeout(() => setI((n) => (n + 1) % stages.length), 2600);
    return () => clearTimeout(t);
  }, [i, paused]);

  const s = stages[i];
  const [rx, ry] = lerpRoute(s.rider);
  const Icon = s.icon;

  return (
    <div className="relative w-full max-w-sm mx-auto" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="absolute -inset-8 bg-gradient-to-br from-mango/40 to-chili/30 blur-3xl rounded-full" />

      <div className="relative rounded-[2.2rem] bg-ink p-3 shadow-2xl">
        <div className="absolute top-5 left-1/2 -translate-x-1/2 w-20 h-5 bg-ink rounded-full z-10" />
        <div className="rounded-[1.7rem] overflow-hidden bg-paper">
          <svg viewBox="0 0 360 290" className="w-full block bg-[#efe6d3]">
            <g stroke="#fff" strokeWidth="10" strokeLinecap="round" fill="none">
              <path d="M-10 70 H370" /><path d="M-10 160 H370" /><path d="M-10 238 H370" />
              <path d="M70 -10 V300" /><path d="M190 -10 V300" /><path d="M290 -10 V300" />
            </g>
            <g fill="#cfdcc9"><rect x="84" y="84" width="92" height="62" rx="8" /><rect x="204" y="172" width="72" height="52" rx="8" /><rect x="10" y="172" width="46" height="52" rx="8" /></g>
            <polyline points={route.map((p) => p.join(",")).join(" ")} fill="none" stroke="#e8491d" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 12" className="anim-dash" opacity={i >= 2 ? 1 : 0.25} />
            <circle cx="70" cy="238" r="16" fill="#f2a93b" stroke="#fff" strokeWidth="3" />
            <text x="70" y="244" textAnchor="middle" fontSize="15">🍴</text>
            <circle cx="290" cy="70" r="16" fill="#4c7a5e" stroke="#fff" strokeWidth="3" />
            <text x="290" y="76" textAnchor="middle" fontSize="15">🏠</text>
            {i >= 2 && (
              <g style={{ transform: `translate(${rx}px, ${ry}px)`, transition: "transform 2.4s cubic-bezier(.4,0,.2,1)" }}>
                <circle r="14" fill="#e8491d" opacity=".3" className="anim-ping" />
                <circle r="16" fill="#e8491d" stroke="#fff" strokeWidth="3" />
                <text y="6" textAnchor="middle" fontSize="15">🛵</text>
              </g>
            )}
          </svg>

          <div className="p-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-chili/10 text-chili flex items-center justify-center shrink-0"><Icon size={18} /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-ink truncate">{s.title}</p>
                <p className="text-[11px] text-ink/50 truncate">{s.sub}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-ink/40">ETA</p>
                <p className="font-display text-lg text-ink leading-none">{s.eta}</p>
              </div>
            </div>
            <div className="flex gap-1.5 mt-4">
              {stages.map((st, idx) => (
                <button key={st.key} onClick={() => setI(idx)} aria-label={st.label} className="flex-1 py-1">
                  <span className={`block h-1.5 rounded-full transition-colors ${idx <= i ? "bg-chili" : "bg-ink/10"}`} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="hidden sm:flex absolute -left-10 top-14 bg-paper rounded-xl shadow-xl px-3 py-2.5 items-center gap-2 anim-float">
        <span className="w-7 h-7 rounded-lg bg-basil/15 text-basil flex items-center justify-center"><Check size={14} /></span>
        <div>
          <p className="text-xs font-medium text-ink leading-tight">Live GPS</p>
          <p className="text-[10px] text-ink/50">Updated every 2s</p>
        </div>
      </div>
    </div>
  );
};

export default LiveDemo;