export default function PriorityBadge({ priority, size = 'sm' }) {
  const config = {
    low: { bg: 'bg-slate-100', text: 'text-slate-600', border: 'border-slate-200' },
    medium: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
    high: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
    critical: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200', pulse: true },
  };

  const c = config[priority] || config.medium;
  const sizeClasses = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span className={`inline-flex items-center gap-1 font-semibold rounded border uppercase tracking-wide ${c.bg} ${c.text} ${c.border} ${sizeClasses} ${c.pulse ? 'animate-pulse-dot' : ''}`}>
      {priority === 'critical' && '🔴 '}
      {priority === 'high' && '🟠 '}
      {priority}
    </span>
  );
}
