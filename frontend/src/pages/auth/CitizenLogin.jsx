import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Shield, Phone, User, ArrowRight, AlertCircle, CheckCircle2 } from 'lucide-react';
import MathCaptcha from '../../components/ui/MathCaptcha';
import OtpInput from '../../components/ui/OtpInput';

export default function CitizenLogin() {
  const { requestOTP, verifyOTP } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState('details'); // 'details' | 'otp'
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    if (!captchaVerified) {
      setError('Please solve the CAPTCHA first.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await requestOTP(name, mobile);
      setStep('otp');
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (otpCode) => {
    setLoading(true);
    setError('');
    try {
      await verifyOTP(mobile, otpCode);
      navigate('/citizen/file');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const onCaptchaVerify = useCallback((verified) => {
    setCaptchaVerified(verified);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-primary-50/30 to-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-primary-600 to-primary-800 flex items-center justify-center shadow-xl mb-4">
            <Shield className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">Citizen Portal</h1>
          <p className="text-sm text-slate-500 mt-1">Delhi CM Grievance Management System</p>
        </div>

        {/* Card */}
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200/60 p-8">
          {error && (
            <div className="mb-6 p-3 bg-rose-50 border border-rose-200 rounded-lg flex items-start gap-2 text-sm text-rose-700 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {step === 'details' ? (
            <form onSubmit={handleRequestOTP} className="space-y-5">
              <h2 className="text-lg font-bold text-slate-900 mb-1">Login / Register</h2>
              <p className="text-sm text-slate-500 mb-4">Enter your details to receive an OTP on your mobile.</p>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full pl-10 pr-4 py-2.5 border border-slate-300 rounded-lg focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Mobile Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <span className="absolute left-9 top-1/2 -translate-y-1/2 text-sm text-slate-500 font-medium">+91</span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    pattern="\d{10}"
                    value={mobile}
                    onChange={e => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="w-full pl-[72px] pr-4 py-2.5 border border-slate-300 rounded-lg focus:border-primary-500 focus:ring-2 focus:ring-primary-200 outline-none transition text-sm font-mono"
                  />
                </div>
              </div>

              <MathCaptcha onVerify={onCaptchaVerify} />

              <button
                type="submit"
                disabled={loading || !captchaVerified || !name || mobile.length !== 10}
                className="w-full flex items-center justify-center gap-2 bg-primary-600 text-white font-semibold py-3 rounded-lg hover:bg-primary-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending OTP...' : 'Get OTP'}
                {!loading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <CheckCircle2 className="w-12 h-12 text-emerald-500 mx-auto mb-3" />
                <h2 className="text-lg font-bold text-slate-900">OTP Sent!</h2>
                <p className="text-sm text-slate-500 mt-1">
                  Enter the 6-digit code sent to <span className="font-mono font-bold text-slate-700">+91 {mobile}</span>
                </p>
              </div>

              <OtpInput onComplete={handleVerifyOTP} />

              <div className="text-center">
                <button
                  onClick={() => { setStep('details'); setError(''); }}
                  className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                >
                  ← Change mobile number
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Government of NCT of Delhi · Chief Minister's Office
        </p>
      </div>
    </div>
  );
}
