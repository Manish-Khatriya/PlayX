import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  RefreshCw,
  ArrowLeft,
  Home,
} from 'lucide-react';
import Logo from '../components/Logo';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function RegisterPage() {
  const [step, setStep] = useState(1); // 1 = Sign Up Form, 2 = Email OTP Verification
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    acceptTerms: true,
  });
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState(null);
  const [resending, setResending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState({});

  const { register, verifyRegistrationOtp, resendRegistrationOtp, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const validate = () => {
    const e = {};
    if (!form.fullName.trim() || form.fullName.trim().length < 2) {
      e.fullName = 'Full name must be at least 2 characters';
    }
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      e.email = 'Please enter a valid email address';
    }
    if (!form.password || form.password.length < 6) {
      e.password = 'Password must be at least 6 characters';
    }
    if (form.password !== form.confirmPassword) {
      e.confirmPassword = 'Passwords do not match';
    }
    if (!form.acceptTerms) {
      e.acceptTerms = 'Please accept the Terms & Conditions';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleRegisterSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    try {
      const res = await register(form.fullName.trim(), form.email.trim(), form.password);
      setDevOtpHint(res.devOtp || null);
      setStep(2);
      showToast(res.message || 'OTP sent to your email!', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || 'Registration failed', 'error');
    }
  };

  const handleVerifyOtp = async (ev) => {
    ev.preventDefault();
    if (otp.trim().length !== 6) {
      showToast('Please enter the 6-digit OTP', 'error');
      return;
    }
    try {
      const userData = await verifyRegistrationOtp(form.email.trim(), otp.trim());
      showToast(`Email verified! Welcome to PlayX, ${userData.fullName}!`, 'success');
      navigate('/');
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid or expired OTP', 'error');
    }
  };

  const handleResend = async () => {
    setResending(true);
    try {
      const res = await resendRegistrationOtp(form.email.trim());
      setDevOtpHint(res.devOtp || null);
      showToast(res.message || 'New OTP sent!', 'info');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not resend OTP', 'error');
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#F7F1FA] px-4 py-8 sm:px-6">
      {/* Subtle Ambient Purple Glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#C084FC]/20 blur-3xl" />
        <div className="absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-[#7C3AED]/15 blur-3xl" />
      </div>

      {/* Top Back-to-Home Navigation Bar */}
      <div className="relative z-10 mb-5 flex w-full max-w-[920px] items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#E6DDF5] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#0D0A13] shadow-sm transition-all hover:border-[#6D1CE8] hover:text-[#6D1CE8] hover:-translate-x-0.5"
        >
          <ArrowLeft className="h-4 w-4" />
          <Home className="h-4 w-4" />
          <span>Back to Home</span>
        </Link>
        <Link
          to="/shop"
          className="text-xs sm:text-sm font-semibold text-[#6B5F6B] transition-colors hover:text-[#6D1CE8]"
        >
          Browse Store &rarr;
        </Link>
      </div>

      {/* Exact 2-Card Split Auth Container matching Reference Design */}
      <div className="relative z-10 grid w-full max-w-[920px] grid-cols-1 gap-5 md:grid-cols-12 items-stretch">
        {/* Left Dark-Purple Gaming Chair Showcase Card */}
        <div className="relative flex min-h-[380px] md:min-h-[560px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#160832] p-8 text-white shadow-[0_24px_55px_rgba(24,7,62,0.30)] md:col-span-6">
          <img
            src="/images/promo-slide-4.jpg?v=3"
            alt="PlayX Pro Gaming Chair"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom select-none"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(18,7,44,0.82) 0%, rgba(18,7,44,0.38) 45%, rgba(18,7,44,0.18) 100%)',
            }}
          />

          <div className="relative z-10">
            <Logo size="md" variant="light" />
            <h1 className="mt-7 font-display text-3xl sm:text-[36px] font-extrabold leading-tight tracking-tight text-white">
              {step === 1 ? 'Join PlayX!' : 'Verify Email'}
            </h1>
            <p className="mt-2.5 max-w-[250px] text-[15px] leading-relaxed text-white/85">
              {step === 1
                ? 'Create your account to start your pro gaming journey.'
                : `Enter the 6-digit OTP sent to ${form.email} to activate your account.`}
            </p>
          </div>

          <div className="relative z-10 mt-auto pt-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#12062B]/65 px-3.5 py-1.5 text-[11px] font-semibold text-white/90 backdrop-blur-md">
              <ShieldCheck className="h-3.5 w-3.5 text-[#C084FC]" />
              Email OTP &amp; JWT Protected
            </span>
          </div>
        </div>

        {/* Right Pure White Sign Up Form Card */}
        <div className="flex flex-col justify-center rounded-[28px] border border-[#EAE2F8] bg-white p-7 sm:p-9 shadow-[0_14px_40px_rgba(108,43,217,0.08)] md:col-span-6">
          {/* Segmented Top Tabs matching Reference Image */}
          <div className="mb-6 grid grid-cols-2 overflow-hidden rounded-xl border border-[#EFE8FA] dark:border-[#2A2242] bg-[#F8F5FC] dark:bg-[#19142B]">
            <Link
              to="/login"
              className="py-2.5 text-center text-sm font-semibold text-[#4B4456] dark:text-[#A89EC0] transition-colors hover:bg-white/60 dark:hover:bg-[#221B38] hover:text-[#6D1CE8] dark:hover:text-white"
            >
              Login
            </Link>
            <div className="border-b-[2.5px] border-[#6D1CE8] dark:border-[#7C3AED] bg-white dark:bg-[#241C3D] py-2.5 text-center text-sm font-bold text-[#6D1CE8] dark:text-[#C4B5FD]">
              Sign Up
            </div>
          </div>

          {step === 1 ? (
            <>
              <form onSubmit={handleRegisterSubmit} className="space-y-3.5" noValidate>
                <div>
                  <label className="mb-1 block text-xs sm:text-sm font-bold text-[#0D0A13]">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    placeholder="Enter your full name"
                    className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#0D0A13] placeholder:text-[#9A92A6] focus:border-[#6D1CE8] focus:outline-none focus:ring-2 focus:ring-[#6D1CE8]/15 ${
                      errors.fullName ? 'border-rose-400' : 'border-[#E6DFF0]'
                    }`}
                  />
                  {errors.fullName && (
                    <p className="mt-1 text-xs text-rose-600">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs sm:text-sm font-bold text-[#0D0A13]">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Enter your email"
                    className={`w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-[#0D0A13] placeholder:text-[#9A92A6] focus:border-[#6D1CE8] focus:outline-none focus:ring-2 focus:ring-[#6D1CE8]/15 ${
                      errors.email ? 'border-rose-400' : 'border-[#E6DFF0]'
                    }`}
                  />
                  {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs sm:text-sm font-bold text-[#0D0A13]">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                        placeholder="Min 6 chars"
                        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-[#0D0A13] placeholder:text-[#9A92A6] focus:border-[#6D1CE8] focus:outline-none focus:ring-2 focus:ring-[#6D1CE8]/15 ${
                          errors.password ? 'border-rose-400' : 'border-[#E6DFF0]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B5F6B] hover:text-[#6D1CE8]"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-xs text-rose-600">{errors.password}</p>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs sm:text-sm font-bold text-[#0D0A13]">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        value={form.confirmPassword}
                        onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                        placeholder="Re-enter"
                        className={`w-full rounded-xl border bg-white px-3.5 py-2.5 pr-9 text-sm text-[#0D0A13] placeholder:text-[#9A92A6] focus:border-[#6D1CE8] focus:outline-none focus:ring-2 focus:ring-[#6D1CE8]/15 ${
                          errors.confirmPassword ? 'border-rose-400' : 'border-[#E6DFF0]'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((p) => !p)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6B5F6B] hover:text-[#6D1CE8]"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.confirmPassword && (
                      <p className="mt-1 text-xs text-rose-600">{errors.confirmPassword}</p>
                    )}
                  </div>
                </div>

                <div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-[#5B5368]">
                    <input
                      type="checkbox"
                      checked={form.acceptTerms}
                      onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                      className="h-4 w-4 rounded border-[#C4B5FD] accent-[#6D1CE8]"
                    />
                    <span>
                      I agree to the{' '}
                      <span className="font-semibold text-[#6D1CE8]">Terms &amp; Conditions</span>.
                    </span>
                  </label>
                  {errors.acceptTerms && (
                    <p className="mt-1 text-xs text-rose-600">{errors.acceptTerms}</p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7B2FF7] to-[#5B14D6] py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(108,43,217,0.35)] transition-all hover:from-[#6D1CE8] hover:to-[#4C1D95] hover:-translate-y-0.5 active:scale-[0.99] disabled:opacity-60"
                >
                  <span>{loading ? 'Sending Verification OTP...' : 'Sign Up & Send OTP'}</span>
                  {!loading && <ArrowRight className="h-4 w-4 stroke-[2.4]" />}
                </button>
              </form>

              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#EFE8FA]" />
                <span className="text-xs font-medium text-[#8C8299]">or</span>
                <div className="h-px flex-1 bg-[#EFE8FA]" />
              </div>

              <GoogleSignInButton label="Sign up with Google" />

              <p className="mt-5 text-center text-sm text-[#5B5368]">
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-[#6D1CE8] hover:underline">
                  Login
                </Link>
              </p>
            </>
          ) : (
            /* Step 2: 6-Digit Email OTP Verification */
            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div className="rounded-2xl border border-[#E6DDF5] bg-[#FAF7FF] p-4 text-center">
                <ShieldCheck className="mx-auto h-10 w-10 text-[#6D1CE8]" />
                <h2 className="mt-2 font-display text-lg font-bold text-[#0D0A13]">
                  Enter 6-Digit Email OTP
                </h2>
                <p className="mt-1 text-xs text-[#6B5F6B]">
                  Sent to <span className="font-semibold text-[#0D0A13]">{form.email}</span>
                </p>

                {devOtpHint && (
                  <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    <strong>Local Dev OTP:</strong>{' '}
                    <span className="font-mono text-sm font-bold tracking-widest text-[#6D1CE8]">
                      {devOtpHint}
                    </span>
                  </div>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-[#0D0A13]">
                  6-Digit Verification Code
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="Enter 6-digit OTP"
                  className="w-full rounded-xl border border-[#E6DFF0] bg-white px-4 py-3 text-center font-mono text-xl font-bold tracking-[0.4em] text-[#0D0A13] focus:border-[#6D1CE8] focus:outline-none focus:ring-2 focus:ring-[#6D1CE8]/15"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7B2FF7] to-[#5B14D6] py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(108,43,217,0.35)] transition-all hover:from-[#6D1CE8] hover:to-[#4C1D95] disabled:opacity-60"
              >
                <span>{loading ? 'Verifying OTP...' : 'Verify OTP & Sign In'}</span>
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>

              <div className="flex items-center justify-between pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex items-center gap-1 font-medium text-[#6B5F6B] hover:text-[#0D0A13]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Change Email
                </button>
                <button
                  type="button"
                  disabled={resending}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-bold text-[#6D1CE8] hover:underline disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {resending ? 'Sending...' : 'Resend OTP'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
