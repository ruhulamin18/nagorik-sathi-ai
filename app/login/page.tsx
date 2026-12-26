'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldCheck,
  User,
  Users,
} from 'lucide-react';
import type { ActiveRole } from '@/types/platform';
import DemoRoleModal from '@/components/auth/DemoRoleModal';
import {
  fetchAuthSession,
  getPortalLabelBn,
  getPortalPathForRole,
  isProtectedRole,
  loginWithCredentials,
  loginWithDemoRole,
  registerCitizenAccount,
  type DemoAccountInfo,
} from '@/lib/auth';

const DEMO_LOGIN_ENABLED =
  process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN !== 'false';
const BD_MOBILE_REGEX = /^01[3-9]\d{8}$/;

type AuthMode = 'login' | 'register';

function parseTargetRole(raw: string | null): ActiveRole | null {
  if (!raw) return null;
  const r = raw.toLowerCase();
  if (r === 'ward_desk' || r === 'helpdesk') return 'ward_desk';
  if (r === 'officer') return 'officer';
  if (r === 'supervisor') return 'supervisor';
  if (r === 'admin') return 'admin';
  if (r === 'researcher') return 'researcher';
  if (r === 'auditor') return 'auditor';
  return null;
}

const TRUST_HIGHLIGHTS = [
  {
    icon: Users,
    text: 'নাগরিক ও কর্মকর্তাদের জন্য আলাদা নিরাপদ কর্মক্ষেত্র',
  },
  {
    icon: Clock,
    text: 'স্বয়ংক্রিয় SLA ট্র্যাকিং ও নিষ্পত্তি তদারকি',
  },
  {
    icon: FileCheck2,
    text: 'পূর্ণাঙ্গ নিরীক্ষা লগ ও রেকর্ড সুরক্ষা',
  },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const demoTriggerRef = useRef<HTMLButtonElement | null>(null);

  const [mode, setMode] = useState<AuthMode>('login');
  const [targetRole, setTargetRole] = useState<ActiveRole | null>(null);

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] = useState(false);
  const [regErrorMsg, setRegErrorMsg] = useState('');
  const [regSubmitting, setRegSubmitting] = useState(false);

  // Demo modal state
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoLoadingRole, setDemoLoadingRole] = useState<
    DemoAccountInfo['role'] | null
  >(null);
  const [demoErrorMsg, setDemoErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const parsed = parseTargetRole(params.get('target'));
    const modeParam = params.get('mode')?.toLowerCase();

    if (modeParam === 'register') {
      setMode('register');
    }

    fetchAuthSession().then((existing) => {
      if (!active) return;
      if (existing && parsed && existing.role === parsed) {
        router.replace(getPortalPathForRole(parsed));
        return;
      }
      setTargetRole(parsed);
    });

    return () => {
      active = false;
    };
  }, [router]);

  const redirectAfterLogin = useCallback(
    (sessionRole: ActiveRole) => {
      if (sessionRole === 'citizen') {
        router.push('/citizen');
        return;
      }

      const destinationRole =
        targetRole &&
        isProtectedRole(targetRole) &&
        (sessionRole === targetRole ||
          (sessionRole === 'admin' &&
            (targetRole === 'researcher' || targetRole === 'auditor')))
          ? targetRole
          : sessionRole;

      router.push(getPortalPathForRole(destinationRole));
    },
    [router, targetRole]
  );

  const handleCloseDemoModal = useCallback(() => {
    if (demoLoadingRole !== null) return;
    setDemoModalOpen(false);
    setDemoErrorMsg('');
  }, [demoLoadingRole]);

  const handleQuickDemoLogin = useCallback(
    async (account: DemoAccountInfo) => {
      setDemoLoadingRole(account.role);
      setDemoErrorMsg('');

      const { session, error } = await loginWithDemoRole(account.role);
      if (!session) {
        setDemoLoadingRole(null);
        setDemoErrorMsg(
          error || 'ডেমো লগইন সম্পন্ন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
        );
        return;
      }

      redirectAfterLogin(session.role);
    },
    [redirectAfterLogin]
  );

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('অনুগ্রহ করে ইমেইল এবং পাসওয়ার্ড উভয়ই প্রদান করুন।');
      return;
    }

    setSubmitting(true);
    const { session, error } = await loginWithCredentials(trimmedEmail, password);
    if (!session) {
      setSubmitting(false);
      setErrorMsg(
        error || 'ইমেইল অথবা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
      return;
    }

    redirectAfterLogin(session.role);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegErrorMsg('');

    const trimmedName = regName.trim();
    const trimmedEmail = regEmail.trim().toLowerCase();
    const cleanedPhone = regPhone.replace(/[\s-]/g, '');

    if (trimmedName.length < 2) {
      setRegErrorMsg('পূর্ণ নাম কমপক্ষে ২ অক্ষরের হতে হবে।');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setRegErrorMsg('অনুগ্রহ করে সঠিক ইমেইল ঠিকানা প্রদান করুন।');
      return;
    }
    if (cleanedPhone && !BD_MOBILE_REGEX.test(cleanedPhone)) {
      setRegErrorMsg(
        'সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)।'
      );
      return;
    }
    if (regPassword.length < 6) {
      setRegErrorMsg('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setRegErrorMsg('পাসওয়ার্ড দুটি মিলছে না।');
      return;
    }

    setRegSubmitting(true);
    const { session, error } = await registerCitizenAccount({
      name: trimmedName,
      email: trimmedEmail,
      phone: cleanedPhone || undefined,
      password: regPassword,
      confirmPassword: regConfirmPassword,
    });

    if (!session) {
      setRegSubmitting(false);
      setRegErrorMsg(
        error || 'নিবন্ধন সম্পন্ন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      );
      return;
    }

    router.push('/citizen');
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setErrorMsg('');
    setRegErrorMsg('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-civic-surface text-civic-text">
      {/* Full-Width Edge-Aligned Minimal Top Navbar */}
      <header className="bg-white border-b border-civic-border-soft shrink-0">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="নাগরিক সাথী এআই হোমপেজ"
            className="flex items-center shrink-0"
          >
            <Image
              src="/Images/Logo.png"
              alt="নাগরিক সাথী AI — নাগরিক সেবা সমন্বয় ও সমস্যা সমাধান প্ল্যাটফর্ম"
              width={210}
              height={48}
              className="h-10 sm:h-11 w-auto object-contain"
              priority
            />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-civic-border bg-white hover:bg-civic-surface-muted text-xs sm:text-sm font-medium text-civic-text transition shrink-0"
          >
            <ArrowLeft
              className="w-4 h-4 text-civic-primary"
              aria-hidden="true"
            />
            <span>নাগরিক পোর্টাল</span>
          </Link>
        </div>
      </header>

      {/* Centered Unified Split Card */}
      <main className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-10 py-6 sm:py-8">
        <div className="max-w-5xl w-full mx-auto">
          {mode === 'login' && targetRole && isProtectedRole(targetRole) && (
            <div
              role="status"
              className="mb-4 rounded-xl border border-civic-primary/25 bg-civic-primary-soft/80 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-civic-primary-dark"
            >
              <ShieldCheck
                className="w-4 h-4 text-civic-primary shrink-0"
                aria-hidden="true"
              />
              <span>
                <strong>{getPortalLabelBn(targetRole)}</strong>-এ প্রবেশ করতে আপনার প্রাতিষ্ঠানিক অ্যাকাউন্ট দিয়ে লগইন করুন।
              </span>
            </div>
          )}

          <div className="rounded-2xl border border-civic-border bg-white shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            {/* Left Branding Panel */}
            <aside
              className="lg:col-span-5 relative bg-gradient-to-br from-civic-primary to-civic-primary-dark text-white px-6 py-5 sm:px-8 sm:py-6 lg:p-10 flex flex-col justify-between overflow-hidden"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px), linear-gradient(135deg, var(--color-civic-primary) 0%, var(--color-civic-primary-dark) 100%)',
                backgroundSize: '20px 20px, 100% 100%',
              }}
            >
              <div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-[11px] font-semibold tracking-wide text-white/95">
                  <ShieldCheck
                    className="w-3.5 h-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  <span>নিরাপদ নাগরিক ও প্রাতিষ্ঠানিক প্রবেশাধিকার</span>
                </div>

                <h2 className="mt-4 lg:mt-6 text-xl sm:text-2xl lg:text-[26px] font-bold leading-snug tracking-tight">
                  একীভূত নাগরিক সেবা ব্যবস্থাপনা
                </h2>
                <p className="mt-2 text-xs sm:text-sm text-white/85 leading-relaxed max-w-sm">
                  অভিযোগ দাখিল, ট্র্যাকিং, আন্তঃবিভাগীয় সমন্বয় এবং সেবার মান তদারকির জন্য নির্ধারিত সুরক্ষিত প্ল্যাটফর্ম।
                </p>

                <ul className="hidden lg:block mt-8 space-y-4">
                  {TRUST_HIGHLIGHTS.map(({ icon: Icon, text }) => (
                    <li
                      key={text}
                      className="flex items-start gap-3 text-sm text-white/90"
                    >
                      <span className="w-8 h-8 rounded-lg bg-white/12 border border-white/15 flex items-center justify-center shrink-0 mt-0.5">
                        <Icon
                          className="w-4 h-4 text-emerald-200"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="leading-snug pt-1">{text}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="hidden lg:block pt-8 mt-8 border-t border-white/15 text-xs text-white/75">
                ঢাকা উত্তর সিটি কর্পোরেশন • পাইলট সংস্করণ
              </div>
            </aside>

            {/* Right Dual-Mode Auth Form Panel */}
            <section
              aria-labelledby="auth-heading"
              className="lg:col-span-7 p-6 sm:p-8 lg:p-10 flex items-center"
            >
              <div className="max-w-[400px] w-full mx-auto">
                {/* Accessible Segmented Tab Switch */}
                <div
                  role="tablist"
                  aria-label="লগইন অথবা নাগরিক নিবন্ধন"
                  className="grid grid-cols-2 p-1 rounded-xl bg-civic-surface-muted border border-civic-border-soft mb-5"
                >
                  <button
                    type="button"
                    role="tab"
                    id="tab-login"
                    aria-selected={mode === 'login'}
                    aria-controls="panel-login"
                    onClick={() => switchMode('login')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic-primary/40 ${
                      mode === 'login'
                        ? 'bg-white text-civic-primary shadow-2xs border border-civic-border-soft'
                        : 'text-civic-muted hover:text-civic-text'
                    }`}
                  >
                    লগইন
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-register"
                    aria-selected={mode === 'register'}
                    aria-controls="panel-register"
                    onClick={() => switchMode('register')}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-sm font-semibold transition cursor-pointer focus:outline-none focus:ring-2 focus:ring-civic-primary/40 ${
                      mode === 'register'
                        ? 'bg-white text-civic-primary shadow-2xs border border-civic-border-soft'
                        : 'text-civic-muted hover:text-civic-text'
                    }`}
                  >
                    নাগরিক নিবন্ধন
                  </button>
                </div>

                {mode === 'login' ? (
                  <div
                    role="tabpanel"
                    id="panel-login"
                    aria-labelledby="tab-login"
                  >
                    <div>
                      <h1
                        id="auth-heading"
                        className="text-2xl font-bold text-civic-heading tracking-tight"
                      >
                        অ্যাকাউন্ট লগইন
                      </h1>
                      <p className="text-sm text-civic-muted mt-1">
                        নাগরিক অথবা কর্মকর্তা অ্যাকাউন্ট দিয়ে প্রবেশ করুন
                      </p>
                    </div>

                    {errorMsg && (
                      <div
                        role="alert"
                        className="mt-4 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 flex items-start gap-2.5"
                      >
                        <AlertCircle
                          className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    <form
                      onSubmit={handleLoginSubmit}
                      className="mt-5 space-y-4"
                      noValidate
                    >
                      <div>
                        <label
                          htmlFor="login-email"
                          className="block text-sm font-semibold text-civic-text mb-1.5"
                        >
                          ইমেইল
                        </label>
                        <div className="relative">
                          <Mail
                            className="w-4 h-4 text-civic-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="login-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="name@civic.gov.bd"
                            className="w-full min-h-[42px] pl-10 pr-4 py-2 rounded-xl border border-civic-border bg-white font-mono text-sm text-civic-text placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-civic-primary/35 focus:border-civic-primary transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="login-password"
                          className="block text-sm font-semibold text-civic-text mb-1.5"
                        >
                          পাসওয়ার্ড
                        </label>
                        <div className="relative">
                          <KeyRound
                            className="w-4 h-4 text-civic-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="login-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            required
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="পাসওয়ার্ড লিখুন"
                            className="w-full min-h-[42px] pl-10 pr-11 py-2 rounded-xl border border-civic-border bg-white text-sm text-civic-text placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-civic-primary/35 focus:border-civic-primary transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            aria-label={
                              showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'
                            }
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-civic-muted hover:text-civic-text hover:bg-civic-surface-muted focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer"
                          >
                            {showPassword ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full min-h-[44px] mt-1 px-5 py-2.5 rounded-xl bg-civic-primary hover:bg-civic-primary-dark disabled:opacity-65 text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-civic-primary cursor-pointer disabled:cursor-not-allowed"
                      >
                        {submitting ? (
                          <>
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>যাচাই হচ্ছে...</span>
                          </>
                        ) : (
                          <span>লগইন করুন</span>
                        )}
                      </button>
                    </form>

                    {DEMO_LOGIN_ENABLED && (
                      <div className="mt-4">
                        <div className="relative flex items-center justify-center my-4">
                          <span
                            className="w-full border-t border-civic-border-soft"
                            aria-hidden="true"
                          />
                          <span className="bg-white px-3 text-xs text-civic-muted absolute">
                            অথবা
                          </span>
                        </div>

                        <button
                          ref={demoTriggerRef}
                          type="button"
                          disabled={submitting}
                          onClick={() => {
                            setDemoErrorMsg('');
                            setDemoModalOpen(true);
                          }}
                          className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-civic-primary/30 bg-civic-primary-soft/50 hover:bg-civic-primary-soft text-civic-primary-dark text-sm font-semibold transition flex items-center justify-between gap-2 focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer disabled:opacity-60"
                        >
                          <span className="flex items-center gap-2">
                            <Users
                              className="w-4 h-4 text-civic-primary shrink-0"
                              aria-hidden="true"
                            />
                            <span>ডেমো অ্যাকাউন্টে প্রবেশ করুন</span>
                          </span>
                          <ChevronRight
                            className="w-4 h-4 text-civic-primary shrink-0"
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div
                    role="tabpanel"
                    id="panel-register"
                    aria-labelledby="tab-register"
                  >
                    <div>
                      <h1
                        id="auth-heading"
                        className="text-2xl font-bold text-civic-heading tracking-tight"
                      >
                        নাগরিক নিবন্ধন
                      </h1>
                      <p className="text-sm text-civic-muted mt-1">
                        নতুন নাগরিক অ্যাকাউন্ট তৈরি করে অভিযোগ ও সেবা পরিচালনা করুন
                      </p>
                    </div>

                    {regErrorMsg && (
                      <div
                        role="alert"
                        className="mt-4 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 flex items-start gap-2.5"
                      >
                        <AlertCircle
                          className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{regErrorMsg}</span>
                      </div>
                    )}

                    <form
                      onSubmit={handleRegisterSubmit}
                      className="mt-4 space-y-3"
                      noValidate
                    >
                      <div>
                        <label
                          htmlFor="reg-name"
                          className="block text-xs sm:text-sm font-semibold text-civic-text mb-1"
                        >
                          পূর্ণ নাম
                        </label>
                        <div className="relative">
                          <User
                            className="w-4 h-4 text-civic-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="reg-name"
                            name="name"
                            type="text"
                            autoComplete="name"
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            placeholder="আপনার পূর্ণ নাম"
                            className="w-full min-h-[40px] pl-10 pr-4 py-2 rounded-xl border border-civic-border bg-white text-sm text-civic-text placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-civic-primary/35 focus:border-civic-primary transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-email"
                          className="block text-xs sm:text-sm font-semibold text-civic-text mb-1"
                        >
                          ইমেইল
                        </label>
                        <div className="relative">
                          <Mail
                            className="w-4 h-4 text-civic-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="reg-email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="w-full min-h-[40px] pl-10 pr-4 py-2 rounded-xl border border-civic-border bg-white font-mono text-sm text-civic-text placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-civic-primary/35 focus:border-civic-primary transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-phone"
                          className="block text-xs sm:text-sm font-semibold text-civic-text mb-1"
                        >
                          মোবাইল নম্বর (ঐচ্ছিক)
                        </label>
                        <div className="relative">
                          <Phone
                            className="w-4 h-4 text-civic-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="reg-phone"
                            name="phone"
                            type="tel"
                            autoComplete="tel"
                            value={regPhone}
                            onChange={(e) => setRegPhone(e.target.value)}
                            placeholder="017XXXXXXXX"
                            className="w-full min-h-[40px] pl-10 pr-4 py-2 rounded-xl border border-civic-border bg-white font-mono text-sm text-civic-text placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-civic-primary/35 focus:border-civic-primary transition"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-password"
                          className="block text-xs sm:text-sm font-semibold text-civic-text mb-1"
                        >
                          পাসওয়ার্ড
                        </label>
                        <div className="relative">
                          <KeyRound
                            className="w-4 h-4 text-civic-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="reg-password"
                            name="password"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="কমপক্ষে ৬ অক্ষর"
                            className="w-full min-h-[40px] pl-10 pr-11 py-2 rounded-xl border border-civic-border bg-white text-sm text-civic-text placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-civic-primary/35 focus:border-civic-primary transition"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPassword((prev) => !prev)}
                            aria-label={
                              showRegPassword
                                ? 'পাসওয়ার্ড লুকান'
                                : 'পাসওয়ার্ড দেখুন'
                            }
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-civic-muted hover:text-civic-text hover:bg-civic-surface-muted focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer"
                          >
                            {showRegPassword ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="reg-confirm-password"
                          className="block text-xs sm:text-sm font-semibold text-civic-text mb-1"
                        >
                          পাসওয়ার্ড নিশ্চিত করুন
                        </label>
                        <div className="relative">
                          <KeyRound
                            className="w-4 h-4 text-civic-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                            aria-hidden="true"
                          />
                          <input
                            id="reg-confirm-password"
                            name="confirmPassword"
                            type={showRegConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            value={regConfirmPassword}
                            onChange={(e) =>
                              setRegConfirmPassword(e.target.value)
                            }
                            placeholder="পাসওয়ার্ড পুনরায় লিখুন"
                            className="w-full min-h-[40px] pl-10 pr-11 py-2 rounded-xl border border-civic-border bg-white text-sm text-civic-text placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-civic-primary/35 focus:border-civic-primary transition"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setShowRegConfirmPassword((prev) => !prev)
                            }
                            aria-label={
                              showRegConfirmPassword
                                ? 'নিশ্চিত পাসওয়ার্ড লুকান'
                                : 'নিশ্চিত পাসওয়ার্ড দেখুন'
                            }
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-lg text-civic-muted hover:text-civic-text hover:bg-civic-surface-muted focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer"
                          >
                            {showRegConfirmPassword ? (
                              <EyeOff className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <Eye className="w-4 h-4" aria-hidden="true" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={regSubmitting}
                        className="w-full min-h-[44px] mt-1 px-5 py-2.5 rounded-xl bg-civic-primary hover:bg-civic-primary-dark disabled:opacity-65 text-white font-semibold text-sm shadow-sm transition flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-civic-primary cursor-pointer disabled:cursor-not-allowed"
                      >
                        {regSubmitting ? (
                          <>
                            <Loader2
                              className="w-4 h-4 animate-spin"
                              aria-hidden="true"
                            />
                            <span>নিবন্ধন হচ্ছে...</span>
                          </>
                        ) : (
                          <span>নিবন্ধন করুন</span>
                        )}
                      </button>
                    </form>
                  </div>
                )}

                {/* Polished Bottom Footer Note */}
                <div className="mt-5 pt-4 border-t border-civic-border-soft text-xs text-civic-muted text-center flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5">
                  <span>সাধারণ নাগরিক? লগইন ছাড়াই অভিযোগ ও সেবা দেখুন</span>
                  <Link
                    href="/"
                    className="text-civic-primary hover:underline font-medium whitespace-nowrap"
                  >
                    নাগরিক পোর্টালে যান
                  </Link>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {DEMO_LOGIN_ENABLED && (
        <DemoRoleModal
          open={demoModalOpen}
          onClose={handleCloseDemoModal}
          onSelectRole={handleQuickDemoLogin}
          loadingRole={demoLoadingRole}
          errorMsg={demoErrorMsg}
          targetRole={targetRole}
          triggerRef={demoTriggerRef}
        />
      )}
    </div>
  );
}
