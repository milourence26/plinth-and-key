import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Sparkles,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const SHOWCASE_SLIDES = [
  {
    title: 'Plinth 75 Mechanical',
    subtitle: '6063 CNC Aluminum · Gasket Mount',
    quote: 'A calmer desk starts with tools made to last.',
    image: '/images/products/plinth-75-mechanical-keyboard.jpg',
    slug: 'plinth-75-mechanical-keyboard',
  },
  {
    title: 'Walnut Plinth Shelf',
    subtitle: 'FSC American Black Walnut · Steel Tray',
    quote: 'Elevate your screen and reclaim quiet space beneath.',
    image: '/images/products/walnut-plinth-dual-monitor-shelf.jpg',
    slug: 'walnut-plinth-dual-monitor-shelf',
  },
  {
    title: 'Foundry Task Lamp',
    subtitle: 'Matte Steel · Precision Brass Joints',
    quote: 'Warm, glare-free light balanced for late evening focus.',
    image: '/images/products/foundry-architect-task-lamp.jpg',
    slug: 'foundry-architect-task-lamp',
  },
];

function evaluatePasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: 'bg-[#DFE3DA]' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { score: 1, label: 'Too short', color: 'bg-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-[#B57B45]' };
  return { score: 4, label: 'Strong', color: 'bg-[#2F5D4A]' };
}

export function LoginPage() {
  const navigate = useNavigate();
  const { signIn, signInDemo } = useAuth();

  const [mode, setMode] = useState('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showForgotTip, setShowForgotTip] = useState(false);
  const [error, setError] = useState(null);

  const [slideIdx, setSlideIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const isSignUp = mode === 'signup';
  const activeSlide = SHOWCASE_SLIDES[slideIdx];
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const pwStrength = evaluatePasswordStrength(password);

  useEffect(() => {
    if (carouselPaused) return undefined;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [carouselPaused]);

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError(null);
    setShowForgotTip(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError(null);

    if (isSignUp && name.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!emailValid) {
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
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <Link
        to="/"
        className="group inline-flex items-center gap-1.5 text-xs font-medium text-[#5E6B61] transition-colors hover:text-[#1A221D]"
      >
        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
        Back to Storefront
      </Link>

      <div className="animate-fade-in mt-4 grid overflow-hidden rounded-3xl border border-[#DFE3DA] bg-white shadow-[0_24px_60px_-30px_rgba(26,34,29,0.18)] lg:grid-cols-12">
        {/* Left Interactive Editorial Showcase Panel */}
        <div
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          className="relative flex flex-col justify-between bg-[#1A221D] p-7 text-[#F4F5F0] sm:p-8 lg:col-span-5"
        >
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-[#DCE3DC]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B57B45]" />
              Plinth &amp; Key · Member Studio
            </span>

            <h2
              key={activeSlide.slug}
              className="animate-card-rise mt-4 font-serif text-3xl leading-[1.12] tracking-tight text-white"
            >
              {activeSlide.quote}
            </h2>
          </div>

          {/* Interactive Studio Product Carousel */}
          <div className="my-5">
            <div className="group relative overflow-hidden rounded-2xl border border-white/10 bg-[#27342C]">
              <img
                key={activeSlide.image}
                src={activeSlide.image}
                alt={`${activeSlide.title} studio preview`}
                className="animate-fade-in aspect-[16/10] w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1A221D]/90 via-[#1A221D]/45 to-transparent p-3.5">
                <div className="flex items-end justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">{activeSlide.title}</p>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#DCE3DC]">
                      {activeSlide.subtitle}
                    </p>
                  </div>
                  <Link
                    to={`/products/${activeSlide.slug}`}
                    className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm transition hover:bg-white hover:text-[#1A221D]"
                  >
                    View
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                {SHOWCASE_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.slug}
                    type="button"
                    onClick={() => {
                      setSlideIdx(idx);
                      setCarouselPaused(true);
                    }}
                    aria-label={`Showcase slide ${idx + 1}: ${slide.title}`}
                    aria-pressed={idx === slideIdx}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      idx === slideIdx
                        ? 'w-7 bg-[#B57B45]'
                        : 'w-2 bg-white/25 hover:bg-white/50'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setSlideIdx((prev) => (prev - 1 + SHOWCASE_SLIDES.length) % SHOWCASE_SLIDES.length);
                    setCarouselPaused(true);
                  }}
                  aria-label="Previous showcase item"
                  className="rounded-full border border-white/15 p-1.5 text-[#DCE3DC] transition hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSlideIdx((prev) => (prev + 1) % SHOWCASE_SLIDES.length);
                    setCarouselPaused(true);
                  }}
                  aria-label="Next showcase item"
                  className="rounded-full border border-white/15 p-1.5 text-[#DCE3DC] transition hover:bg-white/10 hover:text-white active:scale-95 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <ul className="space-y-2 border-t border-white/10 pt-4 text-xs text-[#DCE3DC]">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B57B45]" />
              <span>Auto-fills your details at simulated checkout</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B57B45]" />
              <span>1-click Demo Member access for instant testing</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#B57B45]" />
              <span>Guest browsing &amp; Order Management always open</span>
            </li>
          </ul>
        </div>

        {/* Right Smooth Interactive Form Panel */}
        <div className="flex flex-col justify-center p-7 sm:p-9 lg:col-span-7 lg:p-10">
          <div className="mx-auto w-full max-w-md">
            {/* Sliding Segmented Pill Tab Switcher */}
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="relative grid grid-cols-2 rounded-full border border-[#DFE3DA] bg-[#F4F5F0] p-1"
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-xs transition-transform duration-300 ${
                  isSignUp ? 'translate-x-full' : 'translate-x-0'
                }`}
              />
              <button
                type="button"
                role="tab"
                aria-selected={!isSignUp}
                onClick={() => switchMode('signin')}
                className={`relative z-10 rounded-full py-2 text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                  !isSignUp ? 'text-[#1A221D]' : 'text-[#5E6B61] hover:text-[#1A221D]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignUp}
                onClick={() => switchMode('signup')}
                className={`relative z-10 rounded-full py-2 text-xs font-semibold transition-colors duration-200 cursor-pointer ${
                  isSignUp ? 'text-[#1A221D]' : 'text-[#5E6B61] hover:text-[#1A221D]'
                }`}
              >
                Create Account
              </button>
            </div>

            <div key={mode} className="animate-card-rise mt-6">
              <h1 className="font-serif text-3xl tracking-tight text-[#1A221D]">
                {isSignUp ? 'Create your studio account' : 'Welcome back'}
              </h1>
              <p className="mt-1 text-sm text-[#5E6B61]">
                {isSignUp
                  ? 'Join Plinth & Key for faster simulated checkout.'
                  : 'Enter your details below or jump right in with our demo member.'}
              </p>
            </div>

            {error && (
              <div
                role="alert"
                className="animate-fade-in mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {isSignUp && (
                <div className="animate-card-rise">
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
                      className="w-full rounded-xl border border-[#DFE3DA] bg-[#F4F5F0] py-2.5 pl-10 pr-10 text-sm text-[#1A221D] placeholder:text-[#5E6B61] transition-all duration-200 focus:border-[#2F5D4A] focus:bg-white focus:ring-3 focus:ring-[#2F5D4A]/12 focus:outline-none"
                    />
                    {name.trim().length >= 2 && (
                      <Check className="animate-fade-in pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2F5D4A]" />
                    )}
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
                    className="w-full rounded-xl border border-[#DFE3DA] bg-[#F4F5F0] py-2.5 pl-10 pr-10 text-sm text-[#1A221D] placeholder:text-[#5E6B61] transition-all duration-200 focus:border-[#2F5D4A] focus:bg-white focus:ring-3 focus:ring-[#2F5D4A]/12 focus:outline-none"
                  />
                  {emailValid && (
                    <Check className="animate-fade-in pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2F5D4A]" />
                  )}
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
                    <button
                      type="button"
                      onClick={() => setShowForgotTip((v) => !v)}
                      className="text-xs font-medium text-[#2F5D4A] transition-colors hover:text-[#234738] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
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
                    placeholder="Enter 6+ characters"
                    className="w-full rounded-xl border border-[#DFE3DA] bg-[#F4F5F0] py-2.5 pl-10 pr-11 text-sm text-[#1A221D] placeholder:text-[#5E6B61] transition-all duration-200 focus:border-[#2F5D4A] focus:bg-white focus:ring-3 focus:ring-[#2F5D4A]/12 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[#5E6B61] transition-all duration-150 hover:bg-[#EAECE5] hover:text-[#1A221D] active:scale-95 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {showForgotTip && !isSignUp && (
                  <p className="animate-fade-in mt-2 rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3 py-2 text-xs text-[#5E6B61]">
                    Demo tip: any email and 6+ character password works right away—no reset needed!
                  </p>
                )}

                {isSignUp && password.length > 0 && (
                  <div data-testid="password-strength" className="animate-fade-in mt-2.5">
                    <div className="grid grid-cols-4 gap-1.5">
                      {[1, 2, 3, 4].map((bar) => (
                        <span
                          key={bar}
                          className={`h-1.5 rounded-full transition-all duration-300 ${
                            bar <= pwStrength.score ? pwStrength.color : 'bg-[#DFE3DA]'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="mt-1 text-right font-mono text-[11px] text-[#5E6B61]">
                      Strength: <strong className="text-[#1A221D]">{pwStrength.label}</strong>
                    </p>
                  </div>
                )}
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
                className="group flex w-full items-center justify-center gap-2 rounded-full bg-[#2F5D4A] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#234738] hover:shadow-md active:translate-y-0 active:scale-[0.98] cursor-pointer"
              >
                <span>{isSignUp ? 'Create Account' : 'Sign In'}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-[#5E6B61]">
              <span className="h-px flex-1 bg-[#DFE3DA]" />
              <span>or preview instantly</span>
              <span className="h-px flex-1 bg-[#DFE3DA]" />
            </div>

            <button
              type="button"
              onClick={handleDemoSignIn}
              className="group flex w-full items-center justify-between rounded-2xl border border-[#DFE3DA] bg-[#F4F5F0] px-4 py-3 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#2F5D4A] hover:bg-white hover:shadow-sm active:translate-y-0 active:scale-[0.99] cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2F5D4A] font-mono text-xs font-semibold text-white">
                  ML
                </span>
                <span>
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-[#1A221D]">
                    Continue as Demo Member (Maya Lin)
                    <Sparkles className="h-3.5 w-3.5 text-[#B57B45]" />
                  </span>
                  <span className="block text-[11px] text-[#5E6B61]">
                    maya.lin@example.com · Instant 1-click sign-in
                  </span>
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#5E6B61] transition-transform duration-200 group-hover:translate-x-1 group-hover:text-[#2F5D4A]" />
            </button>

            <p className="mt-5 text-center text-[11px] leading-relaxed text-[#5E6B61]">
              Portfolio Demo Auth · Local session only. Shopping and Order Management stay open
              without signing in.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
