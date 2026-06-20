export default function StatsCard({ title, value, subtitle, icon: Icon, color = 'primary', trend }) {
  const colorMap = {
    primary: 'from-primary-500 to-primary-700',
    success: 'from-emerald-500 to-emerald-700',
    warning: 'from-amber-500 to-amber-700',
    danger: 'from-rose-500 to-rose-700',
    indigo: 'from-indigo-500 to-indigo-700',
    slate: 'from-slate-500 to-slate-700',
  };

  const iconBg = {
    primary: 'bg-primary-400/30',
    success: 'bg-emerald-400/30',
    warning: 'bg-amber-400/30',
    danger: 'bg-rose-400/30',
    indigo: 'bg-indigo-400/30',
    slate: 'bg-slate-400/30',
  };

  return (
    <div className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${colorMap[color]} p-6 text-white shadow-lg`}>
      {/* Decorative circle */}
      <div className="absolute -top-4 -right-4 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -bottom-6 -right-6 w-32 h-32 rounded-full bg-white/5" />
      
      <div className="relative z-10">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-white/80">{title}</p>
            <p className="mt-2 text-3xl font-bold tracking-tight">{value}</p>
            {subtitle && <p className="mt-1 text-sm text-white/70">{subtitle}</p>}
          </div>
          {Icon && (
            <div className={`p-3 rounded-xl ${iconBg[color]}`}>
              <Icon className="w-6 h-6 text-white" />
            </div>
          )}
        </div>
        {trend && (
          <div className="mt-3 flex items-center text-sm">
            <span className={`font-medium ${trend > 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
              {trend > 0 ? '↑' : '↓'} {Math.abs(trend)}%
            </span>
            <span className="ml-1.5 text-white/60">vs last month</span>
          </div>
        )}
      </div>
    </div>
  );
}
