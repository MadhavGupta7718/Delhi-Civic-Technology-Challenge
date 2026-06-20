import { Link } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { FileText, Search, Shield, ArrowRight, CheckCircle2, Clock, Users, BarChart3 } from 'lucide-react';

export default function CitizenHome() {
  const { isAuthenticated } = useAuth();

  const features = [
    { icon: FileText, title: 'File Grievance', desc: 'Submit your complaint with category, location, and supporting evidence', color: 'primary' },
    { icon: Search, title: 'Track Status', desc: 'Check real-time updates on your complaint using your Complaint ID', color: 'indigo' },
    { icon: Clock, title: 'SLA Tracking', desc: 'Every complaint has a guaranteed response time based on priority', color: 'amber' },
    { icon: CheckCircle2, title: 'Resolution Updates', desc: 'Get public updates from the assigned department as they work on your issue', color: 'emerald' },
  ];

  const stats = [
    { value: '20+', label: 'Active Complaints' },
    { value: '11', label: 'Delhi Districts' },
    { value: '4', label: 'Departments' },
    { value: '<72h', label: 'Avg Response Time' },
  ];

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-primary-900 to-slate-900 text-white">
        {/* Background pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)',
            backgroundSize: '48px 48px',
          }} />
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary-500/20 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-500/20 border border-primary-500/30 rounded-full text-xs font-medium text-primary-300 mb-6">
              <Shield className="w-3.5 h-3.5" />
              Government of NCT of Delhi
            </div>
            <h1 className="text-4xl lg:text-5xl font-bold leading-tight mb-4">
              Chief Minister's <br />
              <span className="bg-gradient-to-r from-primary-400 to-indigo-400 bg-clip-text text-transparent">
                Grievance Portal
              </span>
            </h1>
            <p className="text-lg text-slate-300 mb-8 leading-relaxed">
              A transparent platform for Delhi's citizens to file complaints, track resolutions, 
              and hold government departments accountable. Your voice matters.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                to={isAuthenticated ? '/citizen/file' : '/citizen/login'}
                className="inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-xl hover:bg-primary-700 transition shadow-lg shadow-primary-600/25"
              >
                File a Grievance
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/citizen/track"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 backdrop-blur-sm text-white font-semibold rounded-xl hover:bg-white/20 transition border border-white/10"
              >
                Track Complaint
                <Search className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        <div className="relative border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
              {stats.map((stat, i) => (
                <div key={i} className="text-center">
                  <p className="text-2xl lg:text-3xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-slate-400 mt-1 uppercase tracking-wide">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-slate-900 mb-3">How It Works</h2>
          <p className="text-slate-500 max-w-lg mx-auto">A simple, transparent process to ensure your grievance reaches the right department and gets resolved efficiently.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => {
            const colorClasses = {
              primary: 'from-primary-500 to-primary-700',
              indigo: 'from-indigo-500 to-indigo-700',
              amber: 'from-amber-500 to-amber-700',
              emerald: 'from-emerald-500 to-emerald-700',
            };
            return (
              <div key={i} className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colorClasses[feature.color]} flex items-center justify-center mb-4 shadow-md`}>
                  <feature.icon className="w-6 h-6 text-white" />
                </div>
                <div className="text-xs font-bold text-slate-400 mb-2">STEP {i + 1}</div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{feature.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{feature.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 py-16">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <h2 className="text-2xl lg:text-3xl font-bold text-white mb-4">Ready to File a Complaint?</h2>
          <p className="text-primary-100 mb-8">It takes less than 2 minutes. Your complaint will be automatically routed to the correct department.</p>
          <Link
            to={isAuthenticated ? '/citizen/file' : '/citizen/login'}
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-white text-primary-700 font-bold rounded-xl hover:bg-primary-50 transition shadow-xl"
          >
            Get Started
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 text-slate-400 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-primary-400" />
              <span className="text-sm font-medium text-white">Delhi CM Grievance Portal</span>
            </div>
            <p className="text-xs">© 2026 Government of NCT of Delhi. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
