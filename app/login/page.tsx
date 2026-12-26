'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type { ActiveRole } from '@/components/nagorik/types';
import {
  DEMO_ACCOUNTS,
  fetchAuthSession,
  getPortalLabelBn,
  getPortalPathForRole,
  isProtectedRole,
  loginWithCredentials,
  loginWithDemoRole,
  type DemoAccountInfo,
} from '@/lib/auth';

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

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [targetRole, setTargetRole] = useState<ActiveRole | null>(null);
  const [selectedDemoRole, setSelectedDemoRole] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const parsed = parseTargetRole(params.get('target'));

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

  const redirectAfterLogin = (sessionRole: ActiveRole) => {
    const destinationRole =
      targetRole &&
      isProtectedRole(targetRole) &&
      (sessionRole === targetRole ||
        (sessionRole === 'admin' &&
          (targetRole === 'researcher' || targetRole === 'auditor')))
        ? targetRole
        : sessionRole;

    router.push(getPortalPathForRole(destinationRole));
  };

  const handleQuickDemoLogin = async (cred: DemoAccountInfo) => {
    setEmail(cred.email);
    setSelectedDemoRole(cred.role);
    setErrorMsg('');
    setSubmitting(true);

    const { session, error } = await loginWithDemoRole(cred.role);
    if (!session) {
      setSubmitting(false);
      setErrorMsg(
        error || 'ডেমো লগইন সম্পন্ন করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।'
      );
      return;
    }

    redirectAfterLogin(session.role);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    const { session, error } = await loginWithCredentials(email, password);
    if (!session) {
      setSubmitting(false);
      setErrorMsg(
        error ||
          'অবৈধ ইউজার আইডি অথবা পাসওয়ার্ড। অনুগ্রহ করে সঠিক তথ্য দিন অথবা পাশের ডেমো তালিকা থেকে একটি অ্যাকাউন্ট নির্বাচন করুন।'
      );
      return;
    }

    redirectAfterLogin(session.role);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B]">
      {/* Header */}
      <header className="bg-white border-b border-[#E2E8F0] shadow-2xs">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="নাগরিক সাথী এআই হোমপেজ"
            className="flex items-center shrink-0"
          >
            <Image
              src="/Images/Logo.png"
              alt="নাগরিক সাথী AI — নাগরিক সেবা সমন্বয় ও সমস্যা সমাধান প্ল্যাটফর্ম"
              width={230}
              height={54}
              className="h-12 w-auto object-contain"
              priority
            />
          </Link>

          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F1F5F9] text-sm font-semibold text-[#1E293B] transition"
          >
            <ArrowLeft className="w-4 h-4 text-[#005b32]" />
            <span>পাবলিক নাগরিক পোর্টাল</span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Contextual Redirect Banner */}
        {targetRole && isProtectedRole(targetRole) && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-[#005b32]/25 bg-[#F3FAF5] px-4 py-3.5 flex items-start sm:items-center gap-3 text-sm text-[#004425]"
          >
            <ShieldCheck className="w-5 h-5 text-[#005b32] shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold">{getPortalLabelBn(targetRole)}</span>{' '}
              পোর্টালে প্রবেশ করতে অনুগ্রহ করে আপনার প্রাতিষ্ঠানিক অ্যাকাউন্ট দিয়ে লগইন করুন।
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Column: Login Form */}
          <section
            aria-labelledby="login-heading"
            className="lg:col-span-6 bg-white rounded-2xl border border-[#E2E8F0] shadow-xs p-6 sm:p-8"
          >
            <div className="flex items-center gap-3 mb-6">
              <div className="w-11 h-11 rounded-xl bg-[#005b32]/10 text-[#005b32] flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h1
                  id="login-heading"
                  className="text-xl sm:text-2xl font-bold text-[#0F172A]"
                >
                  প্রাতিষ্ঠানিক পোর্টাল লগইন
                </h1>
                <p className="text-xs sm:text-sm text-[#64748B]">
                  হেল্পডেস্ক, বিভাগীয় কর্মকর্তা, তদারকি ও অ্যাডমিন প্রবেশাধিকার
                </p>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-semibold text-[#1E293B] mb-1.5"
                >
                  ইউজার আইডি / ইমেইল (User ID / Email)
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setSelectedDemoRole(null);
                    }}
                    placeholder="example@civic.gov.bd"
                    aria-label="ইউজার আইডি বা ইমেইল"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#005b32] focus:border-[#005b32]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-sm font-semibold text-[#1E293B] mb-1.5"
                >
                  পাসওয়ার্ড (Password)
                </label>
                <div className="relative">
                  <KeyRound
                    className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                    placeholder="••••••••"
                    aria-label="পাসওয়ার্ড"
                    className="w-full min-h-[44px] pl-10 pr-12 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-sm text-[#1E293B] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#005b32] focus:border-[#005b32]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'
                    }
                    className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center rounded-md text-[#64748B] hover:text-[#1E293B] focus:outline-none focus:ring-2 focus:ring-[#005b32]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-5 py-3 rounded-lg bg-[#005b32] hover:bg-[#004425] disabled:opacity-60 text-white font-bold text-sm shadow-xs transition flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#005b32] cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>{submitting ? 'যাচাই হচ্ছে...' : 'লগইন করুন (Login)'}</span>
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-xs text-[#64748B] flex flex-wrap items-center justify-between gap-2">
              <span>নাগরিক অভিযোগ ও সেবা তালিকা লগইন ছাড়াই ব্যবহারযোগ্য।</span>
              <Link
                href="/"
                className="font-semibold text-[#005b32] hover:underline"
              >
                নাগরিক পোর্টালে যান
              </Link>
            </div>
          </section>

          {/* Right Column: Quick Demo Login Box (no plaintext passwords in client bundle) */}
          <aside
            aria-labelledby="demo-credentials-heading"
            className="lg:col-span-6 bg-white rounded-2xl border border-[#CBD5E1] shadow-xs overflow-hidden"
          >
            <div className="bg-[#005b32] text-white px-6 py-4 border-b border-[#004425]">
              <h2
                id="demo-credentials-heading"
                className="text-base sm:text-lg font-bold flex items-center gap-2"
              >
                <ShieldCheck className="w-5 h-5 shrink-0" />
                <span>Quick Demo Login (দ্রুত ডেমো প্রবেশ)</span>
              </h2>
              <p className="text-xs text-white/90 mt-1">
                নিরাপত্তার জন্য পাসওয়ার্ড সার্ভারে যাচাই হয়। দ্রুত পরীক্ষার জন্য নিচের যেকোনো রোলে ক্লিক করলে সরাসরি ডেমো সেশন চালু হবে।
              </p>
            </div>

            <div className="p-5 sm:p-6 space-y-3">
              {DEMO_ACCOUNTS.map((cred) => {
                const isSelected =
                  selectedDemoRole === cred.role ||
                  email.trim().toLowerCase() === cred.email.toLowerCase();
                const isTarget = targetRole === cred.role;

                return (
                  <button
                    key={cred.role}
                    type="button"
                    disabled={submitting}
                    onClick={() => handleQuickDemoLogin(cred)}
                    aria-label={`${cred.labelBn} ডেমো লগইন: ${cred.email}`}
                    className={`w-full min-h-[44px] text-left p-4 rounded-xl border transition focus:outline-none focus:ring-2 focus:ring-[#005b32] disabled:opacity-60 cursor-pointer ${
                      isSelected
                        ? 'border-[#005b32] bg-[#F3FAF5] shadow-2xs'
                        : isTarget
                        ? 'border-[#009e3d] bg-[#F8FAFC] hover:bg-[#F3FAF5]'
                        : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#005b32]/60 hover:bg-[#F3FAF5]/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-sm font-bold text-[#0F172A] flex items-center gap-2 flex-wrap">
                          <span>{cred.labelBn}</span>
                          {isTarget && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#005b32] text-white">
                              নির্বাচিত পোর্টাল
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#64748B] mt-0.5">
                          {cred.designationBn}
                        </div>
                      </div>
                      {isSelected && (
                        <CheckCircle2
                          className="w-5 h-5 text-[#005b32] shrink-0"
                          aria-hidden="true"
                        />
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
                      <span className="font-mono text-[#1E293B]">
                        <strong className="font-sans text-[#475569]">Email:</strong>{' '}
                        {cred.email}
                      </span>
                      <span className="text-[#005b32] font-semibold">
                        এক ক্লিকে প্রবেশ করুন →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
