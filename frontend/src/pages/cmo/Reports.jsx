import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

export default function Reports() {
  const [departments, setDepartments] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/analytics/overview'),
      api.get('/analytics/departments'),
    ]).then(([overviewRes, deptsRes]) => {
      setOverview(overviewRes.data);
      setDepartments(deptsRes.data.data);
    }).catch(console.error).finally(() => setLoading(false));
  }, []);

  const handleCSVExport = async () => {
    setExporting(true);
    try {
      const res = await api.get('/reports/export?format=csv', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `grievance_report_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert('Failed to export report.');
    } finally {
      setExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) return <LoadingSpinner text="Loading reports..." />;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
          <p className="text-sm text-slate-500 mt-1">Generate and export accountability reports.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleCSVExport}
            disabled={exporting}
            className="flex items-center gap-2 px-4 py-2.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition text-sm font-medium disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200 transition text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            Print Report
          </button>
        </div>
      </div>

      {/* Printable Report */}
      <div className="space-y-6">
        {/* Report Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-8">
          <div className="text-center mb-8">
            <h2 className="text-xl font-bold text-slate-900">Delhi CM Grievance Management</h2>
            <h3 className="text-lg text-slate-600">Accountability Report</h3>
            <p className="text-sm text-slate-500 mt-2">Generated on: {new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>

          {/* Summary Stats */}
          {overview && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <div className="text-center p-4 bg-primary-50 rounded-xl">
                <p className="text-3xl font-bold text-primary-600">{overview.total}</p>
                <p className="text-sm text-slate-600">Total Complaints</p>
              </div>
              <div className="text-center p-4 bg-emerald-50 rounded-xl">
                <p className="text-3xl font-bold text-emerald-600">{overview.by_status.resolved}</p>
                <p className="text-sm text-slate-600">Resolved</p>
              </div>
              <div className="text-center p-4 bg-amber-50 rounded-xl">
                <p className="text-3xl font-bold text-amber-600">{overview.by_status.pending}</p>
                <p className="text-sm text-slate-600">Pending</p>
              </div>
              <div className="text-center p-4 bg-rose-50 rounded-xl">
                <p className="text-3xl font-bold text-rose-600">{overview.overdue}</p>
                <p className="text-sm text-slate-600">SLA Breached</p>
              </div>
            </div>
          )}

          {/* Department Performance Table */}
          <h3 className="text-lg font-bold text-slate-900 mb-4">Department Performance</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-slate-200 rounded-xl overflow-hidden">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-slate-600 border-b">Department</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600 border-b">Total</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600 border-b">Resolved</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600 border-b">Pending</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600 border-b">Overdue</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600 border-b">Avg Resolution (hrs)</th>
                  <th className="text-center px-4 py-3 font-semibold text-slate-600 border-b">Resolution Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {departments.map(dept => (
                  <tr key={dept.code} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{dept.department}</td>
                    <td className="px-4 py-3 text-center">{dept.total}</td>
                    <td className="px-4 py-3 text-center text-emerald-600 font-medium">{dept.resolved}</td>
                    <td className="px-4 py-3 text-center text-amber-600 font-medium">{dept.pending}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={dept.overdue > 0 ? 'text-rose-600 font-bold' : 'text-slate-400'}>{dept.overdue}</span>
                    </td>
                    <td className="px-4 py-3 text-center">{dept.avg_resolution_hours ? `${dept.avg_resolution_hours}h` : '—'}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`font-medium ${
                        dept.total > 0 && (dept.resolved / dept.total) >= 0.7 ? 'text-emerald-600' : 'text-amber-600'
                      }`}>
                        {dept.total > 0 ? `${Math.round((dept.resolved / dept.total) * 100)}%` : '—'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Key Metrics */}
          {overview && (
            <div className="mt-8 bg-slate-50 rounded-xl p-6">
              <h4 className="font-bold text-slate-900 mb-3">Key Metrics</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="flex justify-between py-2 border-b border-slate-200">
                  <span className="text-slate-600">Overall Resolution Rate</span>
                  <span className="font-bold text-slate-900">{overview.resolution_rate}%</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200">
                  <span className="text-slate-600">Average Resolution Time</span>
                  <span className="font-bold text-slate-900">{overview.avg_resolution_hours ? `${overview.avg_resolution_hours} hours` : '—'}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200">
                  <span className="text-slate-600">Active Critical Complaints</span>
                  <span className="font-bold text-rose-600">{overview.critical}</span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-200">
                  <span className="text-slate-600">SLA Breached</span>
                  <span className="font-bold text-rose-600">{overview.overdue}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
