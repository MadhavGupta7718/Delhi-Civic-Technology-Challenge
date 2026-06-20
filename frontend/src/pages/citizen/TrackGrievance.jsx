import { useState } from 'react';
import api from '../../services/api';
import { Search, AlertCircle, Clock, MapPin, Building2, FileText } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import PriorityBadge from '../../components/ui/PriorityBadge';
import { formatDateTime, timeAgo } from '../../utils/helpers';

export default function TrackGrievance() {
  const [complaintNumber, setComplaintNumber] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!complaintNumber.trim()) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const res = await api.get(`/complaints/track/${complaintNumber.trim().toUpperCase()}`);
      setResult(res.data);
    } catch (err) {
      setError(err.response?.status === 404
        ? 'No complaint found with this ID. Please check and try again.'
        : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const statusSteps = ['pending', 'assigned', 'in_progress', 'resolved'];
  const currentStepIndex = result ? statusSteps.indexOf(result.complaint.status) : -1;

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      {/* Search */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 mb-8">
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Track Your Grievance</h2>
        <p className="text-sm text-slate-500 mb-6">Enter your Complaint ID to check the current status and timeline updates.</p>

        <form onSubmit={handleSearch} className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              value={complaintNumber}
              onChange={e => setComplaintNumber(e.target.value.toUpperCase())}
              placeholder="e.g. DEL-2026-00001"
              className="w-full pl-11 pr-4 py-3 border border-slate-300 rounded-lg focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition font-mono text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading || !complaintNumber.trim()}
            className="px-6 py-3 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 transition disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? 'Searching...' : 'Track'}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2 text-sm text-rose-700 animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            {error}
          </div>
        )}
      </div>

      {/* Result */}
      {result && (
        <div className="space-y-6 animate-fade-in">
          {/* Complaint Info */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <p className="text-xs text-slate-500 mb-1">Complaint ID</p>
                <p className="text-xl font-mono font-bold text-primary-600">{result.complaint.complaint_number}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={result.complaint.status} size="md" />
                <PriorityBadge priority={result.complaint.priority} size="md" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              <div className="flex items-start gap-2">
                <FileText className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">Category</p>
                  <p className="text-sm font-medium text-slate-900">{result.complaint.category}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">District</p>
                  <p className="text-sm font-medium text-slate-900">{result.complaint.district_name}</p>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Building2 className="w-4 h-4 text-slate-400 mt-0.5" />
                <div>
                  <p className="text-xs text-slate-500">Department</p>
                  <p className="text-sm font-medium text-slate-900">{result.complaint.department_name || 'Pending Assignment'}</p>
                </div>
              </div>
            </div>

            <div className="bg-slate-50 rounded-xl p-4">
              <p className="text-xs font-medium text-slate-500 mb-1">Description</p>
              <p className="text-sm text-slate-700 leading-relaxed">{result.complaint.description}</p>
            </div>

            {result.complaint.admin_remarks && (
              <div className="mt-4 bg-primary-50 rounded-xl p-4 border border-primary-100">
                <p className="text-xs font-medium text-primary-600 mb-1">Latest Update from Department</p>
                <p className="text-sm text-primary-900">{result.complaint.admin_remarks}</p>
              </div>
            )}

            <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
              <span>Filed: {formatDateTime(result.complaint.created_at)}</span>
              <span>Updated: {timeAgo(result.complaint.updated_at)}</span>
            </div>
          </div>

          {/* Progress Steps */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
            <h3 className="text-sm font-bold text-slate-900 mb-6">Progress Tracker</h3>
            <div className="flex items-center justify-between relative">
              {/* Progress line */}
              <div className="absolute top-5 left-0 right-0 h-0.5 bg-slate-200">
                <div
                  className="h-full bg-primary-500 transition-all duration-500"
                  style={{ width: `${Math.max(0, (currentStepIndex / (statusSteps.length - 1)) * 100)}%` }}
                />
              </div>

              {statusSteps.map((step, i) => (
                <div key={step} className="relative flex flex-col items-center z-10">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold border-2 transition ${
                    i <= currentStepIndex
                      ? 'bg-primary-600 border-primary-600 text-white'
                      : 'bg-white border-slate-300 text-slate-400'
                  }`}>
                    {i <= currentStepIndex ? '✓' : i + 1}
                  </div>
                  <p className={`text-xs mt-2 font-medium capitalize ${
                    i <= currentStepIndex ? 'text-primary-600' : 'text-slate-400'
                  }`}>
                    {step.replace('_', ' ')}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Timeline */}
          {result.timeline && result.timeline.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h3 className="text-sm font-bold text-slate-900 mb-6">Activity Timeline</h3>
              <div className="space-y-4">
                {result.timeline.map((entry, i) => (
                  <div key={i} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-3 h-3 rounded-full shrink-0 ${
                        i === result.timeline.length - 1 ? 'bg-primary-500 ring-4 ring-primary-100' : 'bg-slate-300'
                      }`} />
                      {i < result.timeline.length - 1 && <div className="w-0.5 flex-1 bg-slate-200 mt-1" />}
                    </div>
                    <div className="pb-4">
                      <p className="text-sm font-medium text-slate-900">{entry.remarks || `Status changed to ${entry.new_status}`}</p>
                      <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                        <span>{formatDateTime(entry.created_at)}</span>
                        {entry.changed_by_name && <span>by {entry.changed_by_name}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
