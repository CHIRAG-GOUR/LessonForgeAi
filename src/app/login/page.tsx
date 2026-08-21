"use client";

import { useAuth } from '@/lib/firebase/AuthContext';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { errorMessage, errorCode } from '@/lib/errors';

export default function LoginPage() {
  const { user, loading, signInWithGoogle, signInWithEmail, registerWithEmail } = useAuth();
  const router = useRouter();

  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showWelcomeModal, setShowWelcomeModal] = useState(false);
  const [armAngle, setArmAngle] = useState(0);
  const [isHoveringForm, setIsHoveringForm] = useState(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const windowWidth = window.innerWidth;
      const windowHeight = window.innerHeight;

      const originX = windowWidth * 0.25;
      const originY = windowHeight * 0.5;

      const dx = e.clientX - originX;
      const dy = e.clientY - originY;

      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      const rotation = angle + 30; // base offset
      const constrainedRotation = Math.max(-40, Math.min(rotation, 60));

      setArmAngle(constrainedRotation);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    if (!loading && user) {
      router.push('/dashboard');
    } else if (!loading && !user) {
      if (typeof window !== 'undefined' && localStorage.getItem('lessonforge_visited') !== 'true') {
        // Mount-time sync of external state (storage / auth / props) — the effect runs once and settles.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setShowWelcomeModal(true);
      }
    }
  }, [user, loading, router]);

  const handleCloseWelcome = (goToRegister = false) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('lessonforge_visited', 'true');
    }
    setShowWelcomeModal(false);
    if (goToRegister) {
      setIsRegistering(true);
    }
  };

  const handleGoogleSignIn = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(errorMessage(err) || 'Failed to sign in with Google');
      setIsSubmitting(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsSubmitting(true);
    try {
      if (isRegistering) {
        await registerWithEmail(email, password, name);
        setSuccess('Registration successful! Please check your email to verify your account.');
        setIsRegistering(false);
        setPassword('');
      } else {
        await signInWithEmail(email, password);
      }
    } catch (err: unknown) {
      if (errorCode(err) === 'auth/email-already-in-use') {
        setError('This email is already registered. Please sign in instead.');
      } else {
        setError(errorMessage(err) || 'Authentication failed. Please check your credentials.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col lg:flex-row bg-white dark:bg-slate-950">
      {showWelcomeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl p-8 max-w-sm w-full border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-300">
            <div className="h-16 w-16 bg-indigo-100 text-indigo-600 rounded-full mx-auto flex items-center justify-center mb-6">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-center text-slate-800 dark:text-slate-100 mb-2">New to LessonForge?</h3>
            <p className="text-slate-600 dark:text-slate-400 text-center text-sm mb-8">
              If you don&apos;t have an account here yet, you must register using your authorized school email address before you can sign in.
            </p>
            <div className="space-y-3">
              <Button onClick={() => handleCloseWelcome(true)} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl">
                Go to Register
              </Button>
              <button onClick={() => handleCloseWelcome(false)} className="w-full py-2 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-medium transition-colors focus:outline-none">
                I already have an account
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Left Side: Illustration */}
      <div className="hidden lg:flex w-1/2 bg-slate-50 dark:bg-slate-900 relative items-center justify-center overflow-hidden border-r border-slate-200 dark:border-slate-800">
        {/* Decorative Grid Background */}
        <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-20 mix-blend-overlay"></div>
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>

        {/* Animated Avatar SVG */}
        <svg viewBox="0 0 500 600" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full max-w-lg h-auto mx-auto drop-shadow-2xl z-10">
          <defs>
            <style>
              {`
                @keyframes float-ui {
                  0%, 100% { transform: translateY(0px); }
                  50% { transform: translateY(-12px); }
                }
                @keyframes float-char {
                  0%, 100% { transform: translateY(0px); }
                  50% { transform: translateY(-6px); }
                }
                @keyframes jump-in {
                  0% { transform: translateY(0); }
                  15% { transform: translateY(-50px); }
                  30% { transform: translateY(0); }
                  45% { transform: translateY(-25px); }
                  60% { transform: translateY(0); }
                  75% { transform: translateY(-10px); }
                  100% { transform: translateY(0); }
                }
                @keyframes excited-jump {
                  0%, 100% { transform: translateY(0); }
                  50% { transform: translateY(-20px); }
                }
                @keyframes head-bob {
                  0%, 100% { transform: rotate(0deg); }
                  25% { transform: rotate(12deg); }
                  75% { transform: rotate(-5deg); }
                }
                @keyframes twinkle {
                  0%, 100% { opacity: 0.4; transform: scale(0.8); }
                  50% { opacity: 1; transform: scale(1.1); }
                }
                .anim-ui { animation: float-ui 6s ease-in-out infinite; }
                .anim-jump { animation: jump-in 2s ease-out forwards; }
                .anim-excited-jump { animation: excited-jump 0.5s ease-in-out infinite; }
                .anim-head-bob { animation: head-bob 0.6s ease-in-out infinite; transform-origin: 140px 140px; }
                .anim-char { animation: float-char 5s ease-in-out infinite 2s; }
                .anim-star-1 { animation: twinkle 4s ease-in-out infinite; transform-origin: center; }
                .anim-star-2 { animation: twinkle 5s ease-in-out infinite 1s; transform-origin: center; }
                .anim-star-3 { animation: twinkle 3s ease-in-out infinite 2s; transform-origin: center; }
              `}
            </style>
          </defs>

          {/* Background floor lines */}
          <path d="M50 580 L250 580 M300 580 L450 580" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" className="dark:stroke-slate-700" />

          {/* Sparkles */}
          <g className="anim-star-1">
            <path d="M420 180 Q430 180 430 170 Q430 180 440 180 Q430 180 430 190 Q430 180 420 180" fill="#22C55E" />
            <path d="M420 180 Q430 180 430 170 Q430 180 440 180 Q430 180 430 190 Q430 180 420 180" stroke="#22C55E" strokeWidth="3" strokeLinejoin="round" />
          </g>
          <g className="anim-star-2">
            <path d="M180 340 Q190 340 190 330 Q190 340 200 340 Q190 340 190 350 Q190 340 180 340" fill="#4F46E5" />
            <path d="M180 340 Q190 340 190 330 Q190 340 200 340 Q190 340 190 350 Q190 340 180 340" stroke="#4F46E5" strokeWidth="2" strokeLinejoin="round" />
          </g>
          <g className="anim-star-3">
            <path d="M440 130 Q445 130 445 125 Q445 130 450 130 Q445 130 445 135 Q445 130 440 130" fill="#4F46E5" stroke="#4F46E5" strokeWidth="2" />
          </g>

          {/* --- UI CARD --- */}
          <g className="anim-ui">
            <rect x="250" y="50" width="200" height="350" rx="12" fill="white" stroke="#1E293B" strokeWidth="2" className="dark:fill-slate-800 dark:stroke-slate-600" />
            <path d="M250 80 L450 80" stroke="#1E293B" strokeWidth="2" className="dark:stroke-slate-600" />
            <circle cx="270" cy="65" r="5" fill="none" stroke="#1E293B" strokeWidth="1.5" className="dark:stroke-slate-400" />
            <circle cx="290" cy="65" r="5" fill="none" stroke="#1E293B" strokeWidth="1.5" className="dark:stroke-slate-400" />
            <circle cx="310" cy="65" r="5" fill="none" stroke="#1E293B" strokeWidth="1.5" className="dark:stroke-slate-400" />

            {/* Big Avatar */}
            <circle cx="350" cy="150" r="45" fill="none" stroke="#4F46E5" strokeWidth="5" />
            <circle cx="350" cy="135" r="15" fill="#4F46E5" />
            <path d="M315 180 C315 155 385 155 385 180 Z" fill="#4F46E5" />

            {/* Green input */}
            <rect x="275" y="210" width="150" height="20" rx="10" fill="#22C55E" />
            <circle cx="305" cy="220" r="3" fill="white" />
            <circle cx="325" cy="220" r="3" fill="white" />
            <circle cx="345" cy="220" r="3" fill="white" />
            <circle cx="365" cy="220" r="3" fill="white" />

            {/* Blue input */}
            <rect x="275" y="245" width="150" height="20" rx="10" fill="#4F46E5" />
            <circle cx="305" cy="255" r="3" fill="white" />
            <circle cx="325" cy="255" r="3" fill="white" />
            <circle cx="345" cy="255" r="3" fill="white" />
            <circle cx="365" cy="255" r="3" fill="white" />

            {/* Grey button */}
            <rect x="290" y="285" width="120" height="20" rx="4" fill="#E2E8F0" className="dark:fill-slate-600" />

            {/* Lines */}
            <path d="M270 330 L430 330 M270 345 L430 345" stroke="#1E293B" strokeWidth="1.5" className="dark:stroke-slate-600" />
          </g>

          {/* --- CHARACTER --- */}
          <g
            className="transition-transform duration-700 ease-in-out"
            style={{ transform: isHoveringForm ? 'translateX(100px)' : 'translateX(0)' }}
          >
            <g className={isHoveringForm ? 'anim-excited-jump' : 'anim-jump'}>
              <g className="anim-char">
                {/* Right Arm (tracking mouse) */}
                <g style={{ transform: `rotate(${armAngle}deg)`, transformOrigin: '180px 200px', transition: 'transform 0.1s ease-out' }}>
                  <path d="M180 200 L250 160" stroke="#4ADE80" strokeWidth="24" strokeLinecap="round" />
                  {/* Hand pointing */}
                  <path d="M250 160 L270 155" stroke="#FDBA74" strokeWidth="10" strokeLinecap="round" />
                  {/* Fingers pointing */}
                  <path d="M260 160 Q265 165 255 168" stroke="#1E293B" strokeWidth="1.5" fill="none" className="dark:stroke-slate-300" />
                  <path d="M262 165 Q267 170 257 173" stroke="#1E293B" strokeWidth="1.5" fill="none" className="dark:stroke-slate-300" />
                </g>

                {/* Left Leg */}
                <path d="M120 320 L70 560" stroke="#4F46E5" strokeWidth="35" strokeLinecap="round" />
                <path d="M115 320 L65 560" stroke="white" strokeWidth="2" strokeDasharray="5,5" />
                <path d="M50 560 L80 560 L85 580 L40 580 Z" fill="#1E293B" className="dark:fill-slate-800" />

                {/* Right Leg */}
                <path d="M150 320 L160 560" stroke="#4F46E5" strokeWidth="35" strokeLinecap="round" />
                <path d="M145 320 L155 560" stroke="white" strokeWidth="2" strokeDasharray="5,5" />
                <path d="M140 560 L180 560 L185 580 L135 580 Z" fill="#1E293B" className="dark:fill-slate-800" />

                {/* Torso */}
                <path d="M110 180 L170 180 L170 320 L100 320 Z" fill="#4ADE80" />
                {/* Torso detail/folds */}
                <path d="M110 180 L130 250" stroke="#22C55E" strokeWidth="2" />
                <path d="M170 180 L150 260" stroke="#22C55E" strokeWidth="2" />

                {/* Head & Neck */}
                <g className={isHoveringForm ? 'anim-head-bob' : ''}>
                  <rect x="130" y="140" width="20" height="40" fill="#FDBA74" />
                  <path d="M120 120 Q120 80 140 80 Q160 80 160 120 Q160 150 140 150 Q120 150 120 120 Z" fill="#FDBA74" />

                  {/* Ears */}
                  <circle cx="120" cy="120" r="6" fill="#FDBA74" />
                  <circle cx="160" cy="120" r="6" fill="#FDBA74" />

                  {/* Face details (Excited!) */}
                  {/* Left eye: > */}
                  <path d="M130 110 L135 105 L130 100" stroke="#1E293B" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-slate-800" />
                  {/* Right eye: < */}
                  <path d="M150 110 L145 105 L150 100" stroke="#1E293B" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-slate-800" />
                  {/* Nose */}
                  <path d="M140 115 L140 125 L143 125" stroke="#1E293B" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" className="dark:stroke-slate-800" />
                  {/* Mouth (Open smile) */}
                  <path d="M132 132 C132 142 148 142 148 132 Z" fill="#EF4444" stroke="#1E293B" strokeWidth="1.5" className="dark:stroke-slate-800" />

                  {/* Hair (Blue blob) */}
                  <path d="M115 105 C115 70 170 70 165 105 C175 110 155 120 145 115 Z" fill="#4F46E5" />
                </g>

                {/* Left Arm */}
                <path d="M110 190 L80 260 L100 330" stroke="#4ADE80" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
                {/* Left Hand */}
                <path d="M100 330 L110 350" stroke="#FDBA74" strokeWidth="12" strokeLinecap="round" />
              </g>
            </g>
          </g>
        </svg>
      </div>

      {/* Right Side: Form */}
      <div
        className="w-full lg:w-1/2 flex items-center justify-center p-4 sm:p-8 relative z-10 bg-white dark:bg-slate-950 overflow-y-auto lg:overflow-hidden h-full"
        onMouseEnter={() => setIsHoveringForm(true)}
        onMouseLeave={() => setIsHoveringForm(false)}
      >
        <div className="w-full max-w-md my-auto flex flex-col justify-center h-full max-h-[900px]">
          {/* Logo & Branding */}
          <div className="text-center mb-6">
            <img src="/logo-main-cut.png" alt="LessonForge Logo" className="mx-auto w-[72px] object-contain mb-2 drop-shadow-md" />
            <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-teal-600 to-teal-800 dark:from-teal-400 dark:to-teal-200 mb-2 font-[var(--font-heading)]">
              LessonForge
            </h1>
            <p className="text-slate-500 text-sm">Intelligent productivity for educators</p>
          </div>

          {/* Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xl p-8">
            <h2 className="text-lg font-bold text-slate-800 dark:text-slate-100 text-center mb-1">
              {isRegistering ? 'Create an account' : 'Welcome back'}
            </h2>
            <p className="text-xs text-slate-500 text-center mb-6">
              {isRegistering ? 'Register to access intelligent productivity tools' : 'Sign in to start building lessons'}
            </p>

            {error && (
              <div className="mb-5 p-3 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-600 dark:text-red-400 text-center font-medium">
                {error}
              </div>
            )}

            {success && (
              <div className="mb-5 p-3 bg-teal-50 dark:bg-teal-900/30 border border-teal-200 dark:border-teal-800 rounded-xl text-xs text-teal-700 dark:text-teal-300 text-center font-medium">
                {success}
              </div>
            )}

            <form onSubmit={handleEmailAuth} className="space-y-3.5 mb-5">
              {isRegistering && (
                <div>
                  <input
                    type="text"
                    placeholder="Full Name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required={isRegistering}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                  />
                </div>
              )}
              <div>
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <div>
                <input
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/40"
                />
              </div>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-11 bg-[var(--lf-primary)] hover:bg-teal-700 text-white rounded-xl font-semibold text-sm transition-colors disabled:opacity-70 cursor-pointer shadow-sm"
              >
                {isSubmitting
                  ? (isRegistering ? 'Registering...' : 'Signing in...')
                  : (isRegistering ? 'Create Account' : 'Sign in with Email')}
              </Button>
            </form>

            <div className="text-center mb-5">
              <button
                onClick={() => { setIsRegistering(!isRegistering); setError(null); setSuccess(null); }}
                className="text-xs text-teal-600 hover:text-teal-700 dark:text-teal-400 font-medium hover:underline focus:outline-none cursor-pointer"
              >
                {isRegistering ? 'Already have an account? Sign in' : "Don't have an account? Register"}
              </button>
            </div>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800"></div>
              <span className="text-[11px] text-slate-400 font-semibold tracking-wider">OR</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-800"></div>
            </div>

            <Button
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              className="w-full h-11 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 font-medium rounded-xl flex items-center justify-center gap-2.5 transition-all disabled:opacity-70 cursor-pointer text-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              Continue with Google
            </Button>

            <p className="text-[11px] text-slate-400 text-center mt-5 leading-relaxed">
              By continuing, you agree to our Terms of Service.<br />
              Access is restricted to authorized school accounts.
            </p>

            <p className="text-center text-[10px] text-slate-400 mt-3">
              © {new Date().getFullYear()} LessonForge. All rights reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
