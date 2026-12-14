import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage() {
  const navigate = useNavigate();
  const { signIn, signInDemo } = useAuth();

  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState(null);

  const isSignUp = mode === 'signup';

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (isSignUp && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    signIn({ name: isSignUp ? name : '', email });
    navigate('/');
  };

  const handleDemoSignIn = () => {
    signInDemo();
    navigate('/');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E6B61] transition-colors hover:text-[#1A221D]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Storefront
      </Link>

      <div className="animate-fade-in mt-5 grid overflow-hidden rounded-3xl border border-[#DFE3DA] bg-white shadow-[0_24px_60px_-30px_rgba(26,34,29,0.18)] lg:grid-cols-12">
        {/* Left Editorial Studio Panel */}
        <div className="relative flex flex-col justify-between bg-[#1A221D] p-8 text-[#F4F5F0] sm:p-10 lg:col-span-5">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#DCE3DC]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B57B45]" />
              Plinth &amp; Key · Member Studio
            </span>

            <h2 className="mt-5 font-serif text-3xl leading-[1.12] tracking-tight text-white sm:text-4xl">
              A calmer desk starts with tools made to last.
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#B6C2B9]">
              Sign in to pre-fill simulated checkout details and preview a full member header—or
              continue browsing freely as a guest anytime.
            </p>
          </div>

          <div className="my-7 overflow-hidden rounded-2xl border border-white/10 bg-[#27342C]">
            <img
              src="/images/products/plinth-75-mechanical-keyboard.jpg"
              alt="Plinth 75 Mechanical Keyboard studio preview"
              className="aspect-[16/10] w-full object-cover opacity-95"
            />
          </div>

          <ul className="space-y-2.5 text-xs text-[#DCE3DC]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B57B45]" />
              <span>Auto-fills your contact details at checkout</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B57B45]" />
              <span>1-click demo login for portfolio reviewers</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#B57B45]" />
              <span>No password required to browse or manage orders</span>
            </li>
          </ul>
        </div>

        {/* Right Organized Form Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-10 lg:col-span-7 lg:p-12">
          <div className="mx-auto w-full max-w-md">
            {/* Segmented Mode Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 rounded-full border border-[#DFE3DA] bg-[#F4F5F0] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={!isSignUp}
                onClick={() => {
                  setMode('signin');
                  setError(null);
                }}
                className={`rounded-full py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  !isSignUp
                    ? 'bg-white text-[#1A221D] shadow-xs'
                    : 'text-[#5E6B61] hover:text-[#1A221D]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignUp}
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className={`rounded-full py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  isSignUp
                    ? 'bg-white text-[#1A221D] shadow-xs'
                    : 'text-[#5E6B61] hover:text-[#1A221D]'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mt-7">
              <h1 className="font-serif text-3xl tracking-tight text-[#1A221D]">
                {isSignUp ? 'Create your studio account' : 'Welcome back'}
              </h1>
              <p className="mt-1.5 text-sm text-[#5E6B61]">
                {isSignUp
                  ? 'Join Plinth & Key for faster simulated checkout.'
                  : 'Enter your details below or jump straight in with our demo account.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {isSignUp && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-semibold text-[#1A221D]">
                    Full name
                  </label>
                  <div className="relative mt-1.5">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6B61]" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Maya Lin"
                      className="w-full rounded-xl border border-[#DFE3DA] bg-[#F4F5F0] py-2.5 pl-10 pr-4 text-sm text-[#1A221D] placeholder:text-[#5E6B61] transition focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-semibold text-[#1A221D]">
                  Email address
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6B61]" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-[#DFE3DA] bg-[#F4F5F0] py-2.5 pl-10 pr-4 text-sm text-[#1A221D] placeholder:text-[#5E6B61] transition focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#1A221D]"
                  >
                    Password
                  </label>
                  {!isSignUp && (
                    <span className="text-[11px] text-[#5E6B61]">Demo mode · any 6+ chars</span>
                  )}
                </div>
                <div className="relative mt-1.5">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6B61]" />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-[#DFE3DA] bg-[#F4F5F0] py-2.5 pl-10 pr-11 text-sm text-[#1A221D] placeholder:text-[#5E6B61] transition focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-[#5E6B61] transition-colors hover:bg-[#EAECE5] hover:text-[#1A221D] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {!isSignUp && (
                <label className="inline-flex cursor-pointer select-none items-center gap-2 text-xs text-[#5E6B61]">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-[#DFE3DA] accent-[#2F5D4A]"
                  />
                  Keep me signed in on this device
                </label>
              )}

              <button
                type="submit"
                className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#2F5D4A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#234738] hover:shadow-md active:translate-y-0 cursor-pointer"
              >
                <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </form>

            <div className="my-6 flex items-center gap-3 text-xs text-[#5E6B61]">
              <span className="h-px flex-1 bg-[#DFE3DA]" />
              <span>or preview instantly</span>
              <span className="h-px flex-1 bg-[#DFE3DA]" />
            </div>

            <button
              type="button"
              onClick={handleDemoSignIn}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#DFE3DA] bg-[#F4F5F0] px-5 py-3 text-xs font-semibold text-[#1A221D] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2F5D4A] hover:bg-white cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-[#B57B45]" />
              Continue as Demo Member (Maya Lin)
            </button>

            <p className="mt-6 text-center text-[11px] leading-relaxed text-[#5E6B61]">
              Portfolio Demo Auth · Stored locally in your browser. No real credentials are sent or
              required to browse, check out, or manage orders.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
