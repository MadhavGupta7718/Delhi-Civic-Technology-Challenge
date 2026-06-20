import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import CitizenNavbar from './components/layout/CitizenNavbar';
import AdminSidebar from './components/layout/AdminSidebar';

// Auth pages
import CitizenLogin from './pages/auth/CitizenLogin';
import AdminLogin from './pages/auth/AdminLogin';

// Citizen pages
import CitizenHome from './pages/citizen/CitizenHome';
import FileGrievance from './pages/citizen/FileGrievance';
import TrackGrievance from './pages/citizen/TrackGrievance';
import MyComplaints from './pages/citizen/MyComplaints';

// Admin pages (shared by Admin & CMO)
import AdminDashboard from './pages/admin/AdminDashboard';
import ComplaintsFeed from './pages/admin/ComplaintsFeed';
import ComplaintDetail from './pages/admin/ComplaintDetail';
import Analytics from './pages/admin/Analytics';

// CMO-only pages
import ManageAdmins from './pages/cmo/ManageAdmins';
import Reports from './pages/cmo/Reports';

function CitizenLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <CitizenNavbar />
      <main className="flex-grow">{children}</main>
    </div>
  );
}

function App() {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          {/* ─── PUBLIC / CITIZEN ROUTES ─────────────── */}
          <Route path="/" element={<CitizenLayout><CitizenHome /></CitizenLayout>} />
          <Route path="/citizen/login" element={<CitizenLogin />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/citizen/track" element={<CitizenLayout><TrackGrievance /></CitizenLayout>} />

          {/* ─── PROTECTED CITIZEN ROUTES ────────────── */}
          <Route path="/citizen/file" element={
            <ProtectedRoute roles={['citizen']}>
              <CitizenLayout><FileGrievance /></CitizenLayout>
            </ProtectedRoute>
          } />
          <Route path="/citizen/my-complaints" element={
            <ProtectedRoute roles={['citizen']}>
              <CitizenLayout><MyComplaints /></CitizenLayout>
            </ProtectedRoute>
          } />

          {/* ─── ADMIN ROUTES ───────────────────────── */}
          <Route path="/admin" element={
            <ProtectedRoute roles={['admin']}>
              <AdminSidebar />
            </ProtectedRoute>
          }>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="complaints" element={<ComplaintsFeed />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="analytics" element={<Analytics />} />
          </Route>

          {/* ─── CMO ROUTES ─────────────────────────── */}
          <Route path="/cmo" element={
            <ProtectedRoute roles={['cmo']}>
              <AdminSidebar />
            </ProtectedRoute>
          }>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="complaints" element={<ComplaintsFeed />} />
            <Route path="complaints/:id" element={<ComplaintDetail />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="admins" element={<ManageAdmins />} />
            <Route path="reports" element={<Reports />} />
          </Route>
        </Routes>
      </Router>
    </AuthProvider>
  );
}

export default App;
