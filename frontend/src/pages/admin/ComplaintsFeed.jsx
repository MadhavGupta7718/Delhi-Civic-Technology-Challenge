import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { useAuth } from '../../contexts/AuthContext';
import { Search, Filter, RefreshCw, ChevronDown, Eye } from 'lucide-react';
import StatusBadge from '../../components/ui/StatusBadge';
import PriorityBadge from '../../components/ui/PriorityBadge';
import LoadingSpinner from '../../components/ui/LoadingSpinner';
import { formatDate, timeAgo, isSLABreached, getSLARemaining } from '../../utils/helpers';
import { CATEGORIES, STATUSES, PRIORITIES } from '../../utils/constants';

export default function ComplaintsFeed() {
  const { isCMO } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [districts, setDistricts] = useState([]);

  const [filters, setFilters] = useState({
    status: '', category: '', district_id: '', priority: '', search: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    api.get('/districts').then(res => setDistricts(res.data.data)).catch(console.error);
  }, []);

  useEffect(() => {
    fetchComplaints();
  }, [filters]);

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => { if (v) params.set(k, v); });
      const res = await api.get(`/complaints?${params.toString()}`);
      setComplaints(res.data.data);
      setTotal(res.data.total);
    } catch (err) {
      console.error('Failed to fetch complaints:', err);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setFilters({ status: '', category: '', district_id: '', priority: '', search: '' });
  };

  const prefix = isCMO ? '/cmo' : '/admin';

  return (
    <div className="p-6 lg:p-8 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Complaints</h1>
          <p className="text-sm text-slate-500 mt-1">{total} total complaints</p>
        </div>
        <button onClick={fetchComplaints} className="flex items-center gap-2 px-4 py-2 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition text-sm font-medium">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-6">
        <div className="flex gap-3 mb-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by ID or description..."
              value={filters.search}
              onChange={e => setFilters({ ...filters, search: e.target.value })}
              className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-lg focus:border-primary-500 outline-none transition text-sm"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 border rounded-lg text-sm font-medium transition ${
              showFilters ? 'bg-primary-50 border-primary-200 text-primary-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filters
            <ChevronDown className={`w-3 h-3 transition ${showFilters ? 'rotate-180' : ''}`} />
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 animate-fade-in">
            <select value={filters.status} onChange={e => setFilters({ ...filters, status: e.target.value })} className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500">
              <option value="">All Statuses</option>
              {STATUSES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select value={filters.category} onChange={e => setFilters({ ...filters, category: e.target.value })} className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500">
              <option value="">All Categories</option>
              {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
            <select value={filters.district_id} onChange={e => setFilters({ ...filters, district_id: e.target.value })} className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500">
              <option value="">All Districts</option>
              {districts.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <select value={filters.priority} onChange={e => setFilters({ ...filters, priority: e.target.value })} className="border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-primary-500">
              <option value="">All Priorities</option>
              {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
            <button onClick={clearFilters} className="text-xs text-primary-600 hover:text-primary-700 font-medium">Clear All</button>
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <LoadingSpinner />
      ) : complaints.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <p className="text-slate-500">No complaints found matching your criteria.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">ID</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Citizen</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Category</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">District</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Priority</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Status</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">SLA</th>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600">Filed</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map(c => {
                  const sla = getSLARemaining(c.sla_deadline, c.status);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs font-bold text-primary-600">{c.complaint_number}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 text-xs">{c.citizen_name}</p>
                        <p className="text-[10px] text-slate-400">{c.citizen_mobile}</p>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">{c.category}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{c.district_name}</td>
                      <td className="px-4 py-3"><PriorityBadge priority={c.priority} /></td>
                      <td className="px-4 py-3"><StatusBadge status={c.status} /></td>
                      <td className="px-4 py-3">
                        {sla && (
                          <span className={`text-xs font-medium ${sla.breached ? 'text-rose-600' : sla.urgent ? 'text-amber-600' : 'text-slate-500'}`}>
                            {sla.text}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{timeAgo(c.created_at)}</td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => navigate(`${prefix}/complaints/${c.id}`)}
                          className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
