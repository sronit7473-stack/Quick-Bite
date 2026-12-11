// Shared page heading for the dashboards: small mono label, big title, optional actions on the right
const PageHeader = ({ eyebrow, title, subtitle, children }) => (
  <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-ink/10">
    <div className="min-w-0">
      {eyebrow && <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-chili">{eyebrow}</p>}
      <h1 className="font-display text-3xl sm:text-4xl text-ink mt-1">{title}</h1>
      {subtitle && <p className="text-sm text-ink/60 mt-1.5 max-w-xl">{subtitle}</p>}
    </div>
    {children && <div className="flex items-center gap-2 flex-wrap">{children}</div>}
  </div>
);

export default PageHeader;