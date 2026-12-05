import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, Home, ArrowLeft } from 'lucide-react';
import Logo from '../components/Logo';
import GoogleSignInButton from '../components/GoogleSignInButton';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const { login, logout, loading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const validate = () => {
    const e = {};
    if (!email.trim()) e.email = 'Email address is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Password is required';
    else if (password.length < 6) e.password = 'Password must be at least 6 characters';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const standaloneAdmin = import.meta.env.VITE_APP_MODE === 'admin';
  const isAdminPortal = standaloneAdmin || location.pathname.startsWith('/admin');
  const storeUrl = standaloneAdmin ? import.meta.env.VITE_STORE_URL || 'http://localhost:5173' : '/';

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    try {
      const userData = await login(email.trim(), password);
      const userIsAdmin = userData.roles?.includes('ROLE_ADMIN');

      if (isAdminPortal && !userIsAdmin) {
        logout({ silent: true });
        showToast('Access denied: Admin account required on Admin Portal.', 'error');
        return;
      }

      showToast(`Welcome back, ${userData.fullName}!`, 'success');
      if (isAdminPortal) {
        navigate('/admin', { replace: true });
      } else {
        const redirectTo = location.state?.from || '/';
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Invalid email or password', 'error');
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
        {isAdminPortal ? (
          <a
            href={storeUrl}
            className="inline-flex items-center gap-2 rounded-full border border-[#E6DDF5] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#0D0A13] shadow-sm transition-all hover:border-[#6D1CE8] hover:text-[#6D1CE8] hover:-translate-x-0.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <Home className="h-4 w-4" />
            <span>Open Customer Storefront</span>
          </a>
        ) : (
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-[#E6DDF5] bg-white px-4 py-2 text-xs sm:text-sm font-bold text-[#0D0A13] shadow-sm transition-all hover:border-[#6D1CE8] hover:text-[#6D1CE8] hover:-translate-x-0.5"
          >
            <ArrowLeft className="h-4 w-4" />
            <Home className="h-4 w-4" />
            <span>Back to Home</span>
          </Link>
        )}
        {isAdminPortal ? (
          <span className="rounded-full bg-[#6D1CE8] px-3.5 py-1 text-xs font-bold text-white shadow-sm">
            PlayX Admin Portal
          </span>
        ) : (
          <Link
            to="/shop"
            className="text-xs sm:text-sm font-semibold text-[#6B5F6B] transition-colors hover:text-[#6D1CE8]"
          >
            Browse Store &rarr;
          </Link>
        )}
      </div>

      {/* Exact 2-Card Split Auth Container matching the Reference Design */}
      <div className="relative z-10 grid w-full max-w-[920px] grid-cols-1 gap-5 md:grid-cols-12 items-stretch">
        {/* Left Dark-Purple Gaming Chair Showcase Card */}
        <div className="relative flex min-h-[380px] md:min-h-[540px] flex-col justify-between overflow-hidden rounded-[28px] bg-[#160832] p-8 text-white shadow-[0_24px_55px_rgba(24,7,62,0.30)] md:col-span-6">
          {/* Full-Bleed Ultra-HD Purple Gaming Chair Visual */}
          <img
            src="/images/promo-slide-4.jpg?v=3"
            alt="PlayX Pro Gaming Chair"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-bottom select-none"
          />
          {/* Top-Left Readability Scrim */}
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
              Welcome Back!
            </h1>
            <p className="mt-2.5 max-w-[235px] text-[15px] leading-relaxed text-white/85">
              Login to continue your gaming journey.
            </p>
          </div>


        </div>

        {/* Right Pure White Login Form Card */}
        <div className="flex flex-col justify-center rounded-[28px] border border-[#EAE2F8] bg-white p-7 sm:p-9 shadow-[0_14px_40px_rgba(108,43,217,0.08)] md:col-span-6">
          {/* Segmented Top Tabs matching Reference Image */}
          <div className="mb-7 grid grid-cols-2 overflow-hidden rounded-xl border border-[#EFE8FA] dark:border-[#2A2242] bg-[#F8F5FC] dark:bg-[#19142B]">
            <div className="border-b-[2.5px] border-[#6D1CE8] dark:border-[#7C3AED] bg-white dark:bg-[#241C3D] py-2.5 text-center text-sm font-bold text-[#6D1CE8] dark:text-[#C4B5FD]">
              Login
            </div>
            <Link
              to="/register"
              className="py-2.5 text-center text-sm font-semibold text-[#4B4456] dark:text-[#A89EC0] transition-colors hover:bg-white/60 dark:hover:bg-[#221B38] hover:text-[#6D1CE8] dark:hover:text-white"
            >
              Sign Up
            </Link>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#0D0A13]">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className={`w-full rounded-xl border bg-white px-4 py-3 text-sm text-[#0D0A13] placeholder:text-[#9A92A6] transition-colors focus:border-[#6D1CE8] focus:outline-none focus:ring-2 focus:ring-[#6D1CE8]/15 ${
                  errors.email ? 'border-rose-400' : 'border-[#E6DFF0]'
                }`}
              />
              {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-[#0D0A13]">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full rounded-xl border bg-white px-4 py-3 pr-11 text-sm text-[#0D0A13] placeholder:text-[#9A92A6] transition-colors focus:border-[#6D1CE8] focus:outline-none focus:ring-2 focus:ring-[#6D1CE8]/15 ${
                    errors.password ? 'border-rose-400' : 'border-[#E6DFF0]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#6B5F6B] hover:text-[#6D1CE8]"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
            </div>

            {/* Remember me + Forgot Password row */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm font-medium text-[#0D0A13]">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-[#C4B5FD] accent-[#6D1CE8]"
                />
                <span>Remember me</span>
              </label>
              <Link
                to="/forgot-password"
                className="text-xs sm:text-sm font-semibold text-[#6D1CE8] hover:underline"
              >
                Forgot Password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7B2FF7] to-[#5B14D6] py-3.5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(108,43,217,0.35)] transition-all hover:from-[#6D1CE8] hover:to-[#4C1D95] hover:-translate-y-0.5 active:scale-[0.99] disabled:opacity-60"
            >
              <span>{loading ? 'Signing in...' : 'Login'}</span>
              {!loading && <ArrowRight className="h-4 w-4 stroke-[2.4]" />}
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#EFE8FA]" />
            <span className="text-xs font-medium text-[#8C8299]">or</span>
            <div className="h-px flex-1 bg-[#EFE8FA]" />
          </div>

          <GoogleSignInButton label="Continue with Google" />

          <p className="mt-6 text-center text-sm text-[#5B5368]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-bold text-[#6D1CE8] hover:underline">
              Sign Up
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
