import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, KeyRound, Eye, EyeOff, ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import Logo from '../components/Logo';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function ForgotPasswordPage() {
  const [step, setStep] = useState(1); // 1 = Enter Email, 2 = Enter OTP + New Password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState(null);
  const [loading, setLoading] = useState(false);

  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleSendOtp = async (e) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) {
      showToast('Please enter a valid registered email address', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email: email.trim() });
      setDevOtpHint(res.data?.devOtp || null);
      setStep(2);
      showToast(res.data?.message || 'Reset OTP sent to your email!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not send reset OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (otp.trim().length !== 6) {
      showToast('Enter the 6-digit OTP', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('New password must be at least 6 characters', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Passwords do not match', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/reset-password', {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      showToast(res.data?.message || 'Password reset successfully!', 'success');
      navigate('/login');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid or expired OTP', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-playx-ice px-4 py-10">
      <div className="grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-3xl border border-playx-border/80 bg-white shadow-card-hover md:grid-cols-12">
        {/* Left Panel */}
        <div className="flex flex-col justify-between bg-playx-auth p-8 md:col-span-5 lg:p-10">
          <div>
            <Logo size="md" />
            <h1 className="mt-8 font-display text-3xl font-extrabold text-playx-text">
              Reset Your Password
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-playx-deep/80">
              Verify your registered email with a 6-digit OTP and set a brand-new secure password.
            </p>
          </div>
          <div className="my-6 rounded-2xl border border-white/80 bg-white/75 p-5 text-center shadow-sm">
            <ShieldCheck className="mx-auto h-12 w-12 text-playx-primary" />
            <p className="mt-2 text-xs font-semibold text-playx-deep">
              BCrypt Encrypted &bull; 10-Minute OTP Expiry
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-playx-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Login
          </Link>
        </div>

        {/* Right Panel */}
        <div className="p-8 md:col-span-7 lg:p-10">
          <div className="mb-6">
            <span className="rounded-full bg-playx-ice px-3 py-1 text-xs font-bold text-playx-primary">
              Step {step} of 2
            </span>
            <h2 className="mt-3 font-display text-2xl font-bold text-playx-text">
              {step === 1 ? 'Forgot Password?' : 'Verify OTP & Set New Password'}
            </h2>
          </div>

          {step === 1 ? (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-playx-muted" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your PlayX email"
                    className="playx-input pl-10"
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm">
                {loading ? 'Sending Reset OTP...' : 'Send Reset OTP'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>
          ) : (
            <form onSubmit={handleResetPassword} className="space-y-4">
              {devOtpHint && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                  <strong>Local Dev OTP (SMTP not configured):</strong>{' '}
                  <span className="font-mono text-sm font-bold tracking-widest text-playx-primary">
                    {devOtpHint}
                  </span>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                  6-Digit Reset OTP (sent to {email})
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-playx-muted" />
                  <input
                    type="text"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 6-digit OTP"
                    className="playx-input pl-10 font-mono font-bold tracking-widest"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-playx-muted" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="playx-input pl-10 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-playx-muted"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-playx-text">
                  Confirm New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-playx-muted" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter new password"
                    className="playx-input pl-10"
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-sm">
                {loading ? 'Updating Password...' : 'Reset Password'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="text-xs font-medium text-playx-muted hover:text-playx-primary"
              >
                &larr; Change email or resend OTP
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
