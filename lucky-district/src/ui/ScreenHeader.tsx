export function ScreenHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-4 pt-2">
      <h1 className="font-display gold-text text-3xl font-black tracking-wide">{title}</h1>
      {subtitle && <p className="mt-0.5 text-xs text-white/50">{subtitle}</p>}
    </div>
  );
}
