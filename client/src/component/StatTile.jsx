// Small metric tile: mono label, big number, optional hint. tone="dark" for the highlighted one.
const StatTile = ({ icon: Icon, label, value, hint, tone = "light", accent = "text-chili" }) => (
  <div className={`rounded-2xl p-4 border ${tone === "dark" ? "bg-ink text-paper border-ink" : "bg-paper border-ink/10"}`}>
    <div className="flex items-center justify-between gap-2">
      <p className={`font-mono text-[10px] uppercase tracking-[0.14em] ${tone === "dark" ? "text-paper/60" : "text-ink/50"}`}>{label}</p>
      {Icon && <Icon size={15} className={tone === "dark" ? "text-mango" : accent} />}
    </div>
    <p className={`font-display text-3xl mt-2 leading-none ${tone === "dark" ? "" : "text-ink"}`}>{value}</p>
    {hint && <p className={`text-[11px] mt-1.5 ${tone === "dark" ? "text-paper/55" : "text-ink/50"}`}>{hint}</p>}
  </div>
);

export default StatTile;