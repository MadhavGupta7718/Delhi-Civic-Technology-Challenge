import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import {
  LayoutDashboard, FileText, BarChart3, LogOut, Shield, ChevronLeft, ChevronRight,
  Users, Download, AlertTriangle, Menu
} from 'lucide-react';
import { useState } from 'react';

export default function AdminSidebar() {
  const { user, logout, isCMO } = useAuth();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const prefix = isCMO ? '/cmo' : '/admin';

  const navItems = [
    { to: `${prefix}/dashboard`, icon: LayoutDashboard, label: 'Dashboard' },
    { to: `${prefix}/complaints`, icon: FileText, label: 'Complaints' },
    { to: `${prefix}/analytics`, icon: BarChart3, label: 'Analytics' },
    ...(isCMO ? [
      { to: '/cmo/admins', icon: Users, label: 'Manage Admins' },
      { to: '/cmo/reports', icon: Download, label: 'Reports' },
    ] : []),
  ];

  const sidebarContent = (
    <>
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700/50">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-lg shrink-0">
          <Shield className="w-5 h-5 text-white" />
        </div>
        {!collapsed && (
          <div className="overflow-hidden">
            <h1 className="text-sm font-bold text-white leading-tight truncate">Delhi CMO</h1>
            <p className="text-[10px] text-slate-400 leading-tight">{isCMO ? 'CMO Dashboard' : 'Admin Panel'}</p>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-primary-600/20 text-primary-400 shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-700/50'
              }`
            }
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="truncate">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* User info & logout */}
      <div className="border-t border-slate-700/50 p-4">
        {!collapsed && (
          <div className="mb-3 px-1">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 truncate">{user?.email}</p>
            {user?.department_name && (
              <span className="inline-block mt-1.5 px-2 py-0.5 text-[10px] font-medium bg-primary-600/20 text-primary-400 rounded-full">
                {user.department_name}
              </span>
            )}
          </div>
        )}
        <button
          onClick={handleLogout}
          className={`flex items-center gap-2 w-full px-3 py-2 text-sm text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!collapsed && 'Sign Out'}
        </button>
      </div>
    </>
  );

  return (
    <div className="flex h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col bg-slate-900 transition-all duration-300 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        {sidebarContent}
        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="absolute top-20 -right-3 w-6 h-6 bg-slate-700 text-slate-300 rounded-full flex items-center justify-center hover:bg-slate-600 transition z-50 shadow-md"
          style={{ left: collapsed ? '60px' : '248px' }}
        >
          {collapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      </aside>

      {/* Mobile header + overlay */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-slate-900 flex items-center px-4 gap-3">
        <button onClick={() => setMobileOpen(true)} className="text-slate-300 hover:text-white">
          <Menu className="w-6 h-6" />
        </button>
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary-400" />
          <span className="text-sm font-bold text-white">Delhi CMO</span>
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50">
          <div className="absolute inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <aside className="relative w-64 h-full bg-slate-900 flex flex-col animate-slide-in">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 overflow-auto lg:pt-0 pt-14">
        <Outlet />
      </main>
    </div>
  );
}
