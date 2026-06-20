import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { FileText, CheckCircle2, Clock, AlertTriangle, TrendingUp, Users, Timer } from 'lucide-react';
import StatsCard from '../../components/ui/StatsCard';
import StatusBadge from '../../components/ui/StatusBadge';
import PriorityBadge from '../../components/ui/PriorityBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatDateTime, timeAgo, isSLABreached } from '../../utils/helpers';

export default function AdminDashboard() {
  const { user, isCMO } = useAuth();
  const [overview, setOverview] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/overview'),
      api.get('/complaints?limit=5'),
    ]).then(([overviewRes, complaintsRes]) => {
      setOverview(overviewRes.data);
      setRecentComplaints(complaintsRes.data.data);
    }).catch(console.error)
    .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading dashboard..." />;

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          {isCMO ? 'CMO Dashboard' : 'Admin Dashboard'}
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          {isCMO
            ? 'Master overview of all complaints across Delhi'
            : `${user?.department_name || 'Department'} — Complaint Management`
          }
        </p>
      </div>

      {/* Stats Cards */}
      {overview && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <StatsCard
            title="Total Complaints"
            value={overview.total}
            subtitle={`${overview.resolution_rate}% resolved`}
            icon={FileText}
            color="primary"
          />
          <StatsCard
            title="Resolved"
            value={overview.by_status.resolved}
            subtitle={`Avg ${overview.avg_resolution_hours || '—'}h resolution`}
            icon={CheckCircle2}
            color="success"
          />
          <StatsCard
            title="SLA Breached"
            value={overview.overdue}
            subtitle="Require immediate attention"
            icon={AlertTriangle}
            color="danger"
          />
          <StatsCard
            title="Critical Active"
            value={overview.critical}
            subtitle="Highest priority"
            icon={Timer}
            color="warning"
          />
        </div>
      )}

      {/* Status breakdown */}
      {overview && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 mb-8">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Status Overview</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {Object.entries(overview.by_status).map(([status, count]) => (
              <div key={status} className="text-center p-3 bg-slate-50 rounded-xl">
                <p className="text-2xl font-bold text-slate-900">{count}</p>
                <StatusBadge status={status} size="sm" />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Complaints */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">Recent Complaints</h3>
          <a href={`${isCMO ? '/cmo' : '/admin'}/complaints`} className="text-xs font-medium text-primary-600 hover:text-primary-700">
            View All →
          </a>
        </div>
        <div className="divide-y divide-slate-100">
          {recentComplaints.map(c => (
            <div key={c.id} className="px-6 py-4 hover:bg-slate-50 transition">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-primary-600">{c.complaint_number}</span>
                    {isSLABreached(c.sla_deadline, c.status) && (
                      <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-100 text-rose-700 rounded">SLA BREACHED</span>
                    )}
                  </div>
                  <p className="text-sm text-slate-700 truncate">{c.description}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                    <span>{c.citizen_name}</span>
                    <span>{c.district_name}</span>
                    <span>{timeAgo(c.created_at)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
