import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { ArrowLeft, User, MapPin, Building2, Clock, Save, AlertTriangle } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import PriorityBadge from '../../components/ui/PriorityBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatDateTime, timeAgo, getSLARemaining } from '../../utils/helpers';
import { STATUS_FLOW, PRIORITIES } from '../../utils/constants';

export default function ComplaintDetail() {
  const { id } = useParams();
  const { isCMO } = useAuth();
  const navigate = useNavigate();
  const [complaint, setComplaint] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const [newStatus, setNewStatus] = useState('');
  const [newPriority, setNewPriority] = useState('');
  const [remarks, setRemarks] = useState('');
  const [reassignDept, setReassignDept] = useState('');

  useEffect(() => {
    Promise.all([
      api.get(`/complaints/${id}`),
      api.get('/departments'),
    ]).then(([compRes, deptRes]) => {
      setComplaint(compRes.data.complaint);
      setTimeline(compRes.data.timeline);
      setNewStatus(compRes.data.complaint.status);
      setNewPriority(compRes.data.complaint.priority);
      setDepartments(deptRes.data.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, [id]);

  const handleStatusUpdate = async () => {
    if (newStatus === complaint.status && !remarks.trim()) return;
    setUpdating(true);
    try {
      if (newStatus !== complaint.status) {
        await api.put(`/complaints/${id}/status`, { status: newStatus, remarks });
      }
      // Refresh
      const res = await api.get(`/complaints/${id}`);
      setComplaint(res.data.complaint);
      setTimeline(res.data.timeline);
      setRemarks('');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update');
    } finally {
      setUpdating(false);
    }
  };

  const handlePriorityUpdate = async () => {
    if (newPriority === complaint.priority) return;
    setUpdating(true);
    try {
      await api.put(`/complaints/${id}/priority`, { priority: newPriority });
      const res = await api.get(`/complaints/${id}`);
      setComplaint(res.data.complaint);
      setTimeline(res.data.timeline);
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to update priority');
    } finally {
      setUpdating(false);
    }
  };

  const handleReassign = async () => {
    if (!reassignDept) return;
    setUpdating(true);
    try {
      await api.put(`/complaints/${id}/assign`, { department_id: reassignDept });
      const res = await api.get(`/complaints/${id}`);
      setComplaint(res.data.complaint);
      setTimeline(res.data.timeline);
      setReassignDept('');
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reassign');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <LoadingSpinner />;
  if (!complaint) return <div className="p-8 text-center text-slate-500">Complaint not found.</div>;

  const sla = getSLARemaining(complaint.sla_deadline, complaint.status);
  const allowedStatuses = STATUS_FLOW[complaint.status] || [];
  const prefix = isCMO ? '/cmo' : '/admin';

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      {/* Back button */}
      <button onClick={() => navigate(`${prefix}/complaints`)} className="flex items-center gap-2 text-sm text-slate-500 hover:text-slate-700 mb-6 transition">
        <ArrowLeft className="w-4 h-4" /> Back to Complaints
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <p className="font-mono text-lg font-bold text-primary-600">{complaint.complaint_number}</p>
                <p className="text-sm text-slate-500 mt-0.5">Filed {formatDateTime(complaint.created_at)}</p>
              </div>
              <div className="flex items-center gap-2">
                <PriorityBadge priority={complaint.priority} size="md" />
                <StatusBadge status={complaint.status} size="md" />
                {sla?.breached && (
                  <span className="flex items-center gap-1 px-2.5 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-bold">
                    <AlertTriangle className="w-3 h-3" /> {sla.text}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Citizen</p>
                  <p className="text-sm font-medium text-slate-900">{complaint.citizen_name}</p>
                  <p className="text-xs text-slate-400">{complaint.citizen_mobile}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">District</p>
                  <p className="text-sm font-medium text-slate-900">{complaint.district_name}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">Department</p>
                  <p className="text-sm font-medium text-slate-900">{complaint.department_name}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Clock className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-xs text-slate-500">SLA Deadline</p>
                  <p className={`text-sm font-medium ${sla?.breached ? 'text-rose-600' : 'text-slate-900'}`}>
                    {sla?.text || '—'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-4 mb-4">
              <p className="text-xs font-medium text-slate-500 mb-1.5">Description</p>
              <p className="text-sm text-slate-700 leading-relaxed">{complaint.description}</p>
            </div>

            {complaint.admin_remarks && (
              <div className="bg-primary-50 rounded-xl p-4 border border-primary-100">
                <p className="text-xs font-medium text-primary-600 mb-1">Latest Remarks</p>
                <p className="text-sm text-primary-900">{complaint.admin_remarks}</p>
              </div>
            )}

            {complaint.image_url && (
              <div className="mt-4">
                <p className="text-xs font-medium text-slate-500 mb-2">Evidence</p>
                <img src={complaint.image_url} alt="Evidence" className="rounded-xl max-h-64 object-cover border border-slate-200" />
              </div>
            )}
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-6">Activity Timeline</h3>
            <div className="space-y-4">
              {timeline.map((entry, i) => (
                <div key={i} className="flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className={`w-3 h-3 rounded-full shrink-0 ${i === timeline.length - 1 ? 'bg-primary-500 ring-4 ring-primary-100' : 'bg-slate-300'}`} />
                    {i < timeline.length - 1 && <div className="w-0.5 flex-1 bg-slate-200 mt-1" />}
                  </div>
                  <div className="pb-4 flex-1">
                    <p className="text-sm font-medium text-slate-900">{entry.remarks || `Status: ${entry.new_status}`}</p>
                    <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-slate-500">
                      <span>{formatDateTime(entry.created_at)}</span>
                      {entry.changed_by_name && <span>by {entry.changed_by_name}</span>}
                      {entry.new_status && <StatusBadge status={entry.new_status} />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Actions Sidebar */}
        <div className="space-y-6">
          {/* Update Status */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Update Status</h3>
            <div className="space-y-3">
              <select
                value={newStatus}
                onChange={e => setNewStatus(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500"
              >
                <option value={complaint.status}>{complaint.status.replace('_', ' ')} (current)</option>
                {allowedStatuses.map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
              </select>
              <textarea
                placeholder="Add remarks (visible to citizen)..."
                value={remarks}
                onChange={e => setRemarks(e.target.value)}
                rows={3}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500 resize-none"
              />
              <button
                onClick={handleStatusUpdate}
                disabled={updating || (newStatus === complaint.status && !remarks.trim())}
                className="w-full flex items-center justify-center gap-2 bg-primary-600 text-white py-2 rounded-lg hover:bg-primary-700 transition disabled:opacity-50 text-sm font-medium"
              >
                <Save className="w-4 h-4" /> {updating ? 'Updating...' : 'Update Status'}
              </button>
            </div>
          </div>

          {/* Update Priority */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-4">Change Priority</h3>
            <div className="space-y-3">
              <select
                value={newPriority}
                onChange={e => setNewPriority(e.target.value)}
                className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500"
              >
                {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}{p.value === complaint.priority ? ' (current)' : ''}</option>)}
              </select>
              <button
                onClick={handlePriorityUpdate}
                disabled={updating || newPriority === complaint.priority}
                className="w-full bg-amber-600 text-white py-2 rounded-lg hover:bg-amber-700 transition disabled:opacity-50 text-sm font-medium"
              >
                {updating ? 'Updating...' : 'Update Priority'}
              </button>
            </div>
          </div>

          {/* Reassign (CMO only) */}
          {isCMO && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Reassign Department</h3>
              <div className="space-y-3">
                <select
                  value={reassignDept}
                  onChange={e => setReassignDept(e.target.value)}
                  className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500"
                >
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
                <button
                  onClick={handleReassign}
                  disabled={updating || !reassignDept}
                  className="w-full bg-indigo-600 text-white py-2 rounded-lg hover:bg-indigo-700 transition disabled:opacity-50 text-sm font-medium"
                >
                  {updating ? 'Reassigning...' : 'Reassign'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
