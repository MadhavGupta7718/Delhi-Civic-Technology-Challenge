import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import { Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { CATEGORIES } from '../../utils/constants';

export default function FileGrievance() {
  const [districts, setDistricts] = useState([]);
  const [formData, setFormData] = useState({ category: '', district_id: '', description: '', priority: 'medium' });
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState({ type: '', message: '', complaint: null });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.get('/districts').then(res => setDistricts(res.data.data)).catch(console.error);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', message: '', complaint: null });

    try {
      const data = new FormData();
      data.append('category', formData.category);
      data.append('district_id', formData.district_id);
      data.append('description', formData.description);
      data.append('priority', formData.priority);
      if (file) data.append('image', file);

      const res = await api.post('/complaints', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setStatus({ type: 'success', message: res.data.message, complaint: res.data.complaint });
      setFormData({ category: '', district_id: '', description: '', priority: 'medium' });
      setFile(null);
    } catch (err) {
      setStatus({
        type: 'error',
        message: err.response?.data?.error || 'Failed to submit grievance. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  if (status.type === 'success') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 text-center animate-fade-in">
          <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 flex items-center justify-center mb-6">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2">Grievance Registered Successfully!</h2>
          <p className="text-slate-500 mb-6">{status.message}</p>

          <div className="bg-slate-50 rounded-xl p-6 mb-6 inline-block">
            <p className="text-sm text-slate-500 mb-1">Your Complaint ID</p>
            <p className="text-3xl font-mono font-bold text-primary-600">{status.complaint.complaint_number}</p>
            <div className="mt-3 flex items-center justify-center gap-4 text-xs text-slate-500">
              <span>Priority: <span className="font-semibold text-slate-700 uppercase">{status.complaint.priority}</span></span>
              <span>Status: <span className="font-semibold text-slate-700 capitalize">{status.complaint.status}</span></span>
            </div>
          </div>

          <p className="text-sm text-slate-500 mb-6">Please save this ID. You'll need it to track your grievance status.</p>

          <div className="flex flex-wrap justify-center gap-3">
            <Link
              to="/citizen/track"
              className="px-6 py-2.5 bg-slate-900 text-white font-medium rounded-lg hover:bg-slate-800 transition"
            >
              Track Status
            </Link>
            <button
              onClick={() => setStatus({ type: '', message: '', complaint: null })}
              className="px-6 py-2.5 bg-slate-100 text-slate-700 font-medium rounded-lg hover:bg-slate-200 transition"
            >
              File Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 to-primary-800 px-8 py-6 text-white">
          <h2 className="text-2xl font-bold mb-1">File a Grievance</h2>
          <p className="text-primary-100 text-sm">Provide detailed information to help us resolve the issue faster.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {status.type === 'error' && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2 text-sm text-rose-700 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {status.message}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Category *</label>
              <select
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition text-sm"
                value={formData.category}
                onChange={e => setFormData({ ...formData, category: e.target.value })}
              >
                <option value="">Select Category</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">District *</label>
              <select
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-2.5 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition text-sm"
                value={formData.district_id}
                onChange={e => setFormData({ ...formData, district_id: e.target.value })}
              >
                <option value="">Select District</option>
                {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
            <div className="flex gap-2">
              {['low', 'medium', 'high', 'critical'].map(p => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setFormData({ ...formData, priority: p })}
                  className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium border transition capitalize ${
                    formData.priority === p
                      ? p === 'critical' ? 'bg-rose-50 border-rose-300 text-rose-700'
                        : p === 'high' ? 'bg-orange-50 border-orange-300 text-orange-700'
                        : p === 'medium' ? 'bg-amber-50 border-amber-300 text-amber-700'
                        : 'bg-slate-100 border-slate-300 text-slate-700'
                      : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description *</label>
            <textarea
              required
              rows={5}
              placeholder="Describe the issue in detail — include location, duration, and any relevant information..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition text-sm resize-none"
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Upload Evidence (Optional)</label>
            <div
              className="flex justify-center px-6 pt-5 pb-6 border-2 border-slate-300 border-dashed rounded-xl hover:bg-slate-50 hover:border-primary-300 transition cursor-pointer"
              onClick={() => document.getElementById('file-upload').click()}
            >
              <div className="space-y-2 text-center">
                <Upload className="mx-auto h-10 w-10 text-slate-400" />
                <div className="text-sm text-slate-600">
                  <span className="font-medium text-primary-600">Upload a file</span> or drag and drop
                </div>
                <p className="text-xs text-slate-500">PNG, JPG, GIF up to 5MB</p>
                <input id="file-upload" type="file" className="sr-only" accept="image/*" onChange={e => setFile(e.target.files[0])} />
              </div>
            </div>
            {file && (
              <p className="text-sm text-emerald-600 mt-2 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> {file.name}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary-600 text-white font-semibold py-3 rounded-lg hover:bg-primary-700 transition disabled:opacity-50 shadow-md shadow-primary-600/25"
          >
            {loading ? 'Submitting...' : 'Submit Grievance'}
          </button>
        </form>
      </div>
    </div>
  );
}
