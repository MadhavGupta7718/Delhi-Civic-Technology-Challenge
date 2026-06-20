import { useState, useEffect } from 'react';
import api from '../../services/api';
import { FileText, Clock } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import PriorityBadge from '../../components/ui/PriorityBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatDate, timeAgo } from '../../utils/helpers';
import { CATEGORY_ICONS } from '../../utils/constants';

export default function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/complaints/my')
      .then(res => setComplaints(res.data.data))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner text="Loading your complaints..." />;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-slate-900">My Complaints</h2>
        <p className="text-sm text-slate-500 mt-1">All grievances you have filed with the CM's office.</p>
      </div>

      {complaints.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <FileText className="w-12 h-12 text-slate-300 mx-auto mb-4" />
          <h3 className="text-lg font-bold text-slate-900 mb-2">No Complaints Filed Yet</h3>
          <p className="text-sm text-slate-500">You haven't filed any grievances. Start by filing your first complaint.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {complaints.map(c => (
            <div key={c.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition animate-fade-in">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-mono text-sm font-bold text-primary-600">{c.complaint_number}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{CATEGORY_ICONS[c.category]} {c.category} · {c.district_name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <PriorityBadge priority={c.priority} />
                  <StatusBadge status={c.status} />
                </div>
              </div>
              <p className="text-sm text-slate-700 line-clamp-2 mb-3">{c.description}</p>
              {c.admin_remarks && (
                <div className="bg-primary-50 rounded-lg p-3 mb-3 border border-primary-100">
                  <p className="text-xs font-medium text-primary-600">Latest Update:</p>
                  <p className="text-sm text-primary-900 mt-0.5">{c.admin_remarks}</p>
                </div>
              )}
              <div className="flex items-center gap-4 text-xs text-slate-400">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{formatDate(c.created_at)}</span>
                <span>Updated {timeAgo(c.updated_at)}</span>
                {c.department_name && <span>Dept: {c.department_name}</span>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
