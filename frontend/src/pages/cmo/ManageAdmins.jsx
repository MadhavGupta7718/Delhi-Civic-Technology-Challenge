import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Plus, Edit2, Trash2, UserCheck, UserX, Shield } from 'lucide-react';
import Modal from '../../components/ui/Modal';
import LoadingSpinner from '../../components/ui/LoadingSpinner';

export default function ManageAdmins() {
  const [admins, setAdmins] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAdmin, setEditingAdmin] = useState(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '', email: '', password: '', department_id: '', phone: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [adminsRes, deptsRes] = await Promise.all([
        api.get('/admins'),
        api.get('/departments'),
      ]);
      setAdmins(adminsRes.data.data);
      setDepartments(deptsRes.data.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const openCreate = () => {
    setEditingAdmin(null);
    setFormData({ name: '', email: '', password: '', department_id: '', phone: '' });
    setModalOpen(true);
  };

  const openEdit = (admin) => {
    setEditingAdmin(admin);
    setFormData({
      name: admin.name,
      email: admin.email,
      password: '',
      department_id: admin.department_id,
      phone: admin.phone || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingAdmin) {
        const payload = { ...formData };
        if (!payload.password) delete payload.password;
        await api.put(`/admins/${editingAdmin.id}`, payload);
      } else {
        await api.post('/admins', formData);
      }
      setModalOpen(false);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to save admin.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (id) => {
    if (!confirm('Are you sure you want to deactivate this admin?')) return;
    try {
      await api.delete(`/admins/${id}`);
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to deactivate admin.');
    }
  };

  const handleReactivate = async (id) => {
    try {
      await api.put(`/admins/${id}`, { is_active: true });
      fetchData();
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to reactivate admin.');
    }
  };

  if (loading) return <LoadingSpinner text="Loading admins..." />;

  return (
    <div className="p-6 lg:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Admins</h1>
          <p className="text-sm text-slate-500 mt-1">Create and manage department administrators.</p>
        </div>
        <button
          onClick={openCreate}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Add New Admin
        </button>
      </div>

      {/* Admin Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {admins.map(admin => (
          <div key={admin.id} className={`bg-white rounded-2xl border p-6 transition ${
            admin.is_active ? 'border-slate-200 hover:shadow-md' : 'border-rose-200 bg-rose-50/30 opacity-75'
          }`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm ${
                  admin.is_active ? 'bg-gradient-to-br from-primary-500 to-primary-700' : 'bg-slate-400'
                }`}>
                  {admin.name.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h3 className="font-bold text-slate-900">{admin.name}</h3>
                  <p className="text-xs text-slate-500">{admin.email}</p>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                admin.is_active ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
              }`}>
                {admin.is_active ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 mb-4">
              <p className="text-xs text-slate-500">Department</p>
              <p className="text-sm font-medium text-slate-900">{admin.department_name}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <div className="text-center bg-primary-50 rounded-lg p-2">
                <p className="text-lg font-bold text-primary-600">{admin.total_complaints}</p>
                <p className="text-[10px] text-slate-500">Total Assigned</p>
              </div>
              <div className="text-center bg-emerald-50 rounded-lg p-2">
                <p className="text-lg font-bold text-emerald-600">{admin.resolved_complaints}</p>
                <p className="text-[10px] text-slate-500">Resolved</p>
              </div>
            </div>

            {admin.phone && (
              <p className="text-xs text-slate-500 mb-3">📱 {admin.phone}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => openEdit(admin)}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition text-xs font-medium"
              >
                <Edit2 className="w-3.5 h-3.5" /> Edit
              </button>
              {admin.is_active ? (
                <button
                  onClick={() => handleDeactivate(admin.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-rose-50 text-rose-600 rounded-lg hover:bg-rose-100 transition text-xs font-medium"
                >
                  <UserX className="w-3.5 h-3.5" /> Deactivate
                </button>
              ) : (
                <button
                  onClick={() => handleReactivate(admin.id)}
                  className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-100 transition text-xs font-medium"
                >
                  <UserCheck className="w-3.5 h-3.5" /> Reactivate
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingAdmin ? 'Edit Admin' : 'Create New Admin'}
        size="md"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-primary-500"
              placeholder="Rajesh Kumar"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email *</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={e => setFormData({ ...formData, email: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-primary-500"
              placeholder="admin@delhi.gov.in"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Password {editingAdmin ? '(leave blank to keep current)' : '*'}
            </label>
            <input
              type="password"
              required={!editingAdmin}
              value={formData.password}
              onChange={e => setFormData({ ...formData, password: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-primary-500"
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Department *</label>
            <select
              required
              value={formData.department_id}
              onChange={e => setFormData({ ...formData, department_id: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-primary-500"
            >
              <option value="">Select Department</option>
              {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
            <input
              type="tel"
              value={formData.phone}
              onChange={e => setFormData({ ...formData, phone: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-primary-500"
              placeholder="9876543210"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 py-2.5 border border-slate-300 text-slate-600 rounded-lg hover:bg-slate-50 transition text-sm font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition disabled:opacity-50 text-sm font-medium"
            >
              {saving ? 'Saving...' : editingAdmin ? 'Update Admin' : 'Create Admin'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
