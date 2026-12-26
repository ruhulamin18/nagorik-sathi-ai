'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  MapPin,
  ArrowRight,
  ArrowUp,
  Eye,
  PhoneCall,
  Building2,
  Mail,
  Bell,
  User,
  RotateCcw,
  PenLine,
  Megaphone,
  BarChart3,
  FileText,
  Settings,
  CheckCircle2,
  Clock,
  Trash2,
  Droplets,
  Droplet,
  Route,
  Lightbulb,
  Trees,
  LayoutGrid,
  Users,
  LogOut,
  LogIn,
} from 'lucide-react';
import type { PlatformSnapshot, ActiveRole, WorkspaceTab } from './types';
import {
  fetchAuthSession,
  logoutAuthSession,
  isAuthorizedForRole,
  isProtectedRole,
  type DemoAuthSession,
} from '@/lib/auth';
import {
  StatusBadge,
  StatCard,
  PageHeader,
  ImageVersionsContext,
  getDynamicImageSrc,
  useDynamicImageVersions,
} from './design-system';
import PublicHeader from '@/components/layout/PublicHeader';
import PublicFooter from '@/components/layout/PublicFooter';
import HeroSection from '@/components/home/HeroSection';
import StatsSection from '@/components/home/StatsSection';
import RecentCasesTable from '@/components/home/RecentCasesTable';
import MyCasesView from '@/components/cases/MyCasesView';
import AboutHelpView from '@/components/cases/AboutHelpView';
import { OFFICER_DIRECTORY, toBanglaNumber } from '@/data/constants';
import IntakeAndAssistantView from './IntakeAndAssistantView';
import CaseTrackingAndOrchestrationView from './CaseTrackingAndOrchestrationView';
import ServiceDiscoveryAndRagView from './ServiceDiscoveryAndRagView';
import HelpdeskWorkspaceView from './HelpdeskWorkspaceView';
import OfficerAndSupervisorView from './OfficerAndSupervisorView';
import AdminAndResearchView from './AdminAndResearchView';
import WardInteractiveMap from './WardInteractiveMap';

interface NagorikSathiAppProps {
  initialTab?: WorkspaceTab | 'tracking' | 'report' | 'assistant' | string;
  initialRole?: ActiveRole | string;
  initialCaseNumber?: string;
}

function DataLoadAlert({
  message,
  onRetry,
  loading,
}: {
  message: string | null;
  onRetry: () => void;
  loading: boolean;
}) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="relative z-20 mx-auto mt-4 flex max-w-[1440px] items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <span>{message}</span>
      <button
        type="button"
        onClick={onRetry}
        disabled={loading}
        className="shrink-0 rounded border border-red-300 px-3 py-1.5 font-semibold disabled:opacity-60"
      >
        {loading ? 'লোড হচ্ছে...' : 'আবার চেষ্টা করুন'}
      </button>
    </div>
  );
}

function normalizeTab(tab?: string): WorkspaceTab {
  if (!tab) return 'home';
  const t = tab.toLowerCase();
  if (t === 'track' || t === 'tracking') return 'track';
  if (t === 'intake' || t === 'report' || t === 'assistant') return 'intake';
  if (t === 'services') return 'services';
  if (t === 'my_cases' || t === 'my-cases' || t === 'profile') return 'my_cases';
  if (t === 'about' || t === 'help' || t === 'about_help') return 'about_help';
  if (t === 'supervisor') return 'supervisor';
  if (t === 'officer') return 'officer';
  if (t === 'admin') return 'admin';
  if (t === 'research') return 'research';
  return 'home';
}

function normalizeRole(role?: string): ActiveRole {
  if (!role) return 'citizen';
  const r = role.toLowerCase();
  if (r === 'ward_desk' || r === 'assisted' || r === 'assisted_agent')
    return 'ward_desk';
  if (r === 'officer' || r === 'field_officer') return 'officer';
  if (r === 'supervisor') return 'supervisor';
  if (r === 'admin' || r === 'system_admin') return 'admin';
  if (r === 'researcher') return 'researcher';
  if (r === 'auditor') return 'auditor';
  return 'citizen';
}

const EMPTY_SNAPSHOT: PlatformSnapshot = {
  users: [],
  roles: [],
  wards: [],
  departments: [],
  assets: [],
  responsibilityRules: [],
  slaRules: [],
  services: [],
  governmentDocuments: [],
  cases: [],
  caseTasks: [],
  caseEvents: [],
  evidence: [],
  routingReviews: [],
  duplicateCandidates: [],
  feedbackAppeals: [],
  notifications: [],
  auditLogs: [],
  integrationLogs: [],
  researchEvaluations: [],
  lastSyncedAt: '',
};

export default function NagorikSathiApp({
  initialTab = 'home',
  initialRole = 'citizen',
  initialCaseNumber,
}: NagorikSathiAppProps) {
  const router = useRouter();
  const [authSession, setAuthSessionState] = useState<DemoAuthSession | null>(
    null
  );
  const [authChecked, setAuthChecked] = useState<boolean>(
    () => !isProtectedRole(normalizeRole(initialRole))
  );
  const [snapshot, setSnapshot] = useState<PlatformSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [dataLoadError, setDataLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() =>
    normalizeTab(initialTab)
  );
  const [activeRole, setActiveRole] = useState<ActiveRole>(() =>
    normalizeRole(initialRole)
  );

  // Sync citizen navigation tab with URL query param (?tab=...) so refreshes and shared links open the right tab
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const urlTab = params.get('tab');
    if (urlTab && activeRole === 'citizen') {
      const normalized = normalizeTab(urlTab);
      if (normalized !== activeTab) {
        Promise.resolve().then(() => setActiveTab(normalized));
      }
    }
    // Run only once on mount to hydrate ?tab=...
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || activeRole !== 'citizen') return;
    const url = new URL(window.location.href);
    const currentParam = url.searchParams.get('tab');
    if (activeTab === 'home') {
      if (currentParam !== null) {
        url.searchParams.delete('tab');
        window.history.replaceState({}, '', url.pathname + (url.search ? url.search : ''));
      }
    } else if (currentParam !== activeTab) {
      url.searchParams.set('tab', activeTab);
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  }, [activeTab, activeRole]);
  const [selectedCaseNumber, setSelectedCaseNumber] = useState<string>(
    initialCaseNumber || 'NS-2026-1001'
  );
  const [linkedCaseNumber, setLinkedCaseNumber] = useState<string | null>(null);
  const [selectedComplaintCategory, setSelectedComplaintCategory] = useState<
    string | null
  >(null);
  const [selectedWardId, setSelectedWardId] = useState<string>('ALL');
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [quickSearchError, setQuickSearchError] = useState('');
  const [showScrollTop, setShowScrollTop] = useState(false);
  const imageVersions = useDynamicImageVersions(snapshot?.imageVersions);

  const applyPlatformData = useCallback(
    (json: PlatformSnapshot) => {
      setSnapshot(json);
      setDataLoadError(null);
      if (initialCaseNumber && json.cases) {
        const matched = json.cases.find(
          (c: any) =>
            c.caseNumber?.toLowerCase() === initialCaseNumber.toLowerCase()
        );
        if (matched) {
          setSelectedCaseNumber(matched.caseNumber);
        }
      } else if (json.cases?.length > 0) {
        setSelectedCaseNumber((prev) => prev || json.cases[0].caseNumber);
      }
      setLoading(false);
    },
    [initialCaseNumber]
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    setDataLoadError(null);
    try {
      const res = await fetch('/api/platform', { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.error || `Failed to load platform data: HTTP ${res.status}`
        );
      }
      applyPlatformData(json);
    } catch (err) {
      console.error('Failed to load platform data:', err);
      setDataLoadError(
        err instanceof Error ? err.message : 'প্ল্যাটফর্মের তথ্য লোড করা যায়নি।'
      );
      setLoading(false);
    }
  }, [applyPlatformData]);

  useEffect(() => {
    let active = true;
    fetch('/api/platform', { cache: 'no-store' })
      .then((res) => {
        return res.json().then((json) => {
          if (!res.ok) {
            throw new Error(
              json.error || `Failed to load platform data: HTTP ${res.status}`
            );
          }
          return json;
        });
      })
      .then((json) => {
        if (active) applyPlatformData(json);
      })
      .catch((err) => {
        console.error('Failed to load platform data:', err);
        if (active) {
          setDataLoadError(
            err instanceof Error
              ? err.message
              : 'প্ল্যাটফর্মের তথ্য লোড করা যায়নি।'
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [applyPlatformData]);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 260);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.search);
    const urlRole = params.get('role');
    const effectiveRole = urlRole ? normalizeRole(urlRole) : normalizeRole(initialRole);

    fetchAuthSession().then((session) => {
      if (!active) return;

      if (isProtectedRole(effectiveRole) && !isAuthorizedForRole(session, effectiveRole)) {
        router.replace(`/login?target=${effectiveRole}`);
        return;
      }

      setAuthSessionState(session);
      if (isProtectedRole(effectiveRole)) {
        setActiveRole(effectiveRole);
        if (effectiveRole === 'officer') setActiveTab('officer');
        else if (effectiveRole === 'supervisor') setActiveTab('supervisor');
        else if (effectiveRole === 'admin') setActiveTab('admin');
        else if (effectiveRole === 'researcher') setActiveTab('research');
      }
      setAuthChecked(true);
    });

    return () => {
      active = false;
    };
  }, [initialRole, router]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = useCallback(async () => {
    await logoutAuthSession();
    setAuthSessionState(null);
    setActiveRole('citizen');
    setActiveTab('home');
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      router.push('/');
    } else {
      scrollToTop();
    }
  }, [router]);

  const handleRoleSwitch = async (newRole: ActiveRole) => {
    if (isProtectedRole(newRole)) {
      const latestSession = await fetchAuthSession();
      setAuthSessionState(latestSession);
      if (!isAuthorizedForRole(latestSession, newRole)) {
        router.push(`/login?target=${newRole}`);
        return;
      }
    }

    setActiveRole(newRole);
    if (newRole === 'citizen') {
      setActiveTab('home');
      if (typeof window !== 'undefined' && window.location.pathname !== '/') {
        router.push('/');
        return;
      }
    } else if (newRole === 'officer') {
      setActiveTab('officer');
    } else if (newRole === 'supervisor') {
      setActiveTab('supervisor');
    } else if (newRole === 'admin' || newRole === 'researcher') {
      setActiveTab('admin');
    }
    scrollToTop();
  };

  const handleQuickTrackSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setQuickSearchError('');
    const q = quickSearchQuery.trim().toLowerCase();
    if (!q) {
      setQuickSearchError(
        'অনুগ্রহ করে একটি বৈধ অভিযোগ নম্বর লিখুন (যেমন: NS-2026-1001)।'
      );
      return;
    }

    if (!snapshot?.cases) return;

    const found = snapshot.cases.find(
      (c) =>
        c.caseNumber?.toLowerCase().includes(q) ||
        c.title?.toLowerCase().includes(q) ||
        c.landmark?.toLowerCase().includes(q)
    );

    if (found) {
      setSelectedCaseNumber(found.caseNumber);
      setActiveTab('track');
    } else {
      setQuickSearchError(
        'এই নম্বরে কোনো অভিযোগ পাওয়া যায়নি। উদাহরণ: NS-2026-1001 লিখে খুঁজুন।'
      );
    }
  };

  if (!authChecked || (loading && activeRole !== 'citizen')) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-6">
        <div className="bg-white p-4 rounded-xl border border-[#E2E8F0] shadow-xs mb-4">
          <Image
            src={getDynamicImageSrc('Logo.png', imageVersions)}
            alt="নাগরিক সাথী AI"
            width={220}
            height={52}
            className="h-12 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        <p className="text-sm text-[#64748B] font-medium">
          নাগরিক সেবা সমন্বয় ও সমস্যা সমাধান প্ল্যাটফর্ম লোড হচ্ছে...
        </p>
      </div>
    );
  }

  // ============================================================================
  // SEPARATE INSTITUTIONAL WORKSPACES (B, C, D, E)
  // ============================================================================
  if (activeRole === 'ward_desk') {
    return (
      <ImageVersionsContext.Provider value={imageVersions}>
        <DataLoadAlert
          message={dataLoadError}
          onRetry={fetchData}
          loading={loading}
        />
        <HelpdeskWorkspaceView
          snapshot={snapshot}
          activeRole="ward_desk"
          onRoleChange={handleRoleSwitch}
          onSnapshotUpdated={setSnapshot}
        />
      </ImageVersionsContext.Provider>
    );
  }

  if (activeRole === 'officer') {
    return (
      <ImageVersionsContext.Provider value={imageVersions}>
        <DataLoadAlert
          message={dataLoadError}
          onRetry={fetchData}
          loading={loading}
        />
        <OfficerAndSupervisorView
          mode="officer"
          snapshot={snapshot}
          activeRole="officer"
          onRoleChange={handleRoleSwitch}
          onSnapshotUpdated={setSnapshot}
          onOpenCaseTracker={(caseNum) => {
            setSelectedCaseNumber(caseNum);
            setActiveRole('citizen');
            setActiveTab('track');
          }}
        />
      </ImageVersionsContext.Provider>
    );
  }

  if (activeRole === 'supervisor') {
    return (
      <ImageVersionsContext.Provider value={imageVersions}>
        <DataLoadAlert
          message={dataLoadError}
          onRetry={fetchData}
          loading={loading}
        />
        <OfficerAndSupervisorView
          mode="supervisor"
          snapshot={snapshot}
          activeRole="supervisor"
          onRoleChange={handleRoleSwitch}
          onSnapshotUpdated={setSnapshot}
          onOpenCaseTracker={(caseNum) => {
            setSelectedCaseNumber(caseNum);
            setActiveRole('citizen');
            setActiveTab('track');
          }}
        />
      </ImageVersionsContext.Provider>
    );
  }

  if (
    activeRole === 'admin' ||
    activeRole === 'researcher' ||
    activeRole === 'auditor'
  ) {
    return (
      <ImageVersionsContext.Provider value={imageVersions}>
        <DataLoadAlert
          message={dataLoadError}
          onRetry={fetchData}
          loading={loading}
        />
        <AdminAndResearchView
          snapshot={snapshot}
          activeSubTab="admin"
          activeRole={activeRole}
          onRoleChange={handleRoleSwitch}
          onRefresh={fetchData}
          onSnapshotUpdated={setSnapshot}
        />
      </ImageVersionsContext.Provider>
    );
  }

  // ============================================================================
  // WORKSPACE A: CITIZEN PORTAL (Public Website + Citizen Features)
  // ============================================================================
  const cases = snapshot.cases || [];
  const totalCasesCount = cases.length;
  const resolvedCount = cases.filter((c) =>
    ['Resolved', 'Closed'].includes(c.status)
  ).length;
  const activeCasesCount = cases.filter(
    (c) => !['Resolved', 'Closed'].includes(c.status)
  ).length;
  const overdueCount = cases.filter((c) => Boolean(c.isOverdue)).length;
  const resolutionRatePercent =
    totalCasesCount > 0 ? Math.round((resolvedCount / totalCasesCount) * 100) : 0;
  const reopenedCases = cases.filter((c) => c.status === 'Reopened');

  // Public Navigation Links (Strictly text-only, NO icons next to link text, NO duplicate "নতুন অভিযোগ" link)
  const publicNavLinks: { id: WorkspaceTab; label: string }[] = [
    { id: 'home', label: 'হোমপেজ' },
    { id: 'track', label: 'অভিযোগ ট্র্যাকিং' },
    { id: 'services', label: 'সেবা তালিকা' },
    { id: 'about_help', label: 'সহায়তা ও যোগাযোগ' },
  ];

  return (
    <ImageVersionsContext.Provider value={imageVersions}>
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#1E293B] relative">
      {/* Full-Page Bangladesh Civic & Heritage Line-Art Frame (bg3.png) */}
      <div
        className="fixed inset-0 pointer-events-none opacity-45 z-0"
        style={{
          backgroundImage: `url('${getDynamicImageSrc('bg3.png', imageVersions)}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'top center',
          backgroundRepeat: 'no-repeat',
        }}
      />

      {/* Top Institutional Utility Bar (#005b32) */}
      <div className="relative z-30 bg-civic-primary text-white text-[11px] border-b border-civic-primary-dark">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 min-h-7 py-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-white shrink-0" />
            <span className="font-medium text-white truncate">
              গণপ্রজাতন্ত্রী বাংলাদেশ সরকার • ঢাকা উত্তর সিটি কর্পোরেশন (DNCC) • নাগরিক সেবা বাতায়ন
            </span>
            <span className="hidden lg:inline text-white/40 shrink-0">|</span>
            <span className="hidden lg:inline text-white/90 shrink-0">
              হটলাইন: ১৬১০৬ • জরুরি সেবা: ৩৩৩ / ৯৯৯
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="inline-flex items-center px-2 py-0.5 rounded bg-civic-primary-dark border border-white/25 text-[11px] font-semibold text-white leading-tight">
              নাগরিক পোর্টাল (Citizen Portal)
            </span>
          </div>
        </div>
      </div>

      {/* Public Navbar:
          - Left: Official Logo.png image (/public/Images/Logo.png)
          - Center: Pure Text Links (No icons, No duplication)
          - Right: Single Primary Action Button ("নতুন অভিযোগ") */}
      <PublicHeader
        activeTab={activeTab}
        publicNavLinks={publicNavLinks}
        authSession={authSession}
        imageVersions={imageVersions}
        onSelectTab={(tab) => {
          if (tab === 'my_cases') {
            router.push(authSession?.role === 'citizen' ? '/citizen?section=cases' : '/login');
            return;
          }
          setActiveTab(tab);
        }}
        onStartNewComplaint={() => {
          setLinkedCaseNumber(null);
          setSelectedComplaintCategory(null);
          setActiveTab('intake');
        }}
        onLogout={handleLogout}
        onScrollTop={scrollToTop}
      />

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        <DataLoadAlert
          message={dataLoadError}
          onRetry={fetchData}
          loading={loading}
        />
        {/* ================================================================ */}
        {/* TAB 1: CITIZEN HOMEPAGE                                          */}
        {/* ================================================================ */}
        {activeTab === 'home' && (
          <div className="space-y-8">
            {/* ============================================================== */}
            {/* REDESIGNED GOVERNMENT-GRADE HERO SECTION                       */}
            {/* ============================================================== */}
            <HeroSection
              imageVersions={imageVersions}
              totalCasesCount={totalCasesCount}
              activeCasesCount={activeCasesCount}
              resolvedCount={resolvedCount}
              overdueCount={overdueCount}
              quickSearchQuery={quickSearchQuery}
              quickSearchError={quickSearchError}
              onQuickSearchChange={(value) => {
                setQuickSearchQuery(value);
                if (quickSearchError) setQuickSearchError('');
              }}
              onQuickSearchSubmit={handleQuickTrackSearch}
              onStartNewComplaint={() => {
                setLinkedCaseNumber(null);
                setSelectedComplaintCategory(null);
                setActiveTab('intake');
              }}
              onOpenTracking={() => setActiveTab('track')}
            />
            <StatsSection
              imageVersions={imageVersions}
              totalCasesCount={totalCasesCount}
              resolvedCount={resolvedCount}
              activeCasesCount={activeCasesCount}
              resolutionRatePercent={resolutionRatePercent}
              onViewAllServices={() => setActiveTab('services')}
              onSelectCategory={(labelBn) => {
                setLinkedCaseNumber(null);
                setSelectedComplaintCategory(labelBn);
                setActiveTab('intake');
              }}
            />
            <RecentCasesTable
              cases={cases}
              departments={snapshot.departments || []}
              caseTasks={snapshot.caseTasks || []}
              loading={loading}
              onTrackCase={(caseNumber) => {
                setSelectedCaseNumber(caseNumber);
                setActiveTab('track');
              }}
              onViewAll={() => setActiveTab('track')}
            />
            {/* Departmental Directory Cards with bg1.png Subtle Texture */}
            <section className="relative overflow-hidden bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 shadow-2xs space-y-4">
              <Image
                src={getDynamicImageSrc('bg1.png', imageVersions)}
                alt=""
                fill
                className="object-cover object-bottom opacity-35 pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />
              <div className="relative z-10">
                <span className="text-xs font-bold text-[#005b32]">
                  দপ্তর ও দায়িত্বপ্রাপ্ত কর্মকর্তা পরিচিতি
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-[#1E293B] mt-0.5">
                  কোন সমস্যার জন্য কোন দপ্তর ও কর্মকর্তা দায়িত্বপ্রাপ্ত
                </h2>
              </div>

              <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  {
                    code: 'DEPT-WASTE',
                    titleBn: 'বর্জ্য অপসারণ ও পরিচ্ছন্নতা ব্যবস্থাপনা',
                    howSolvedBn:
                      'ওয়ার্ড সুপারভাইজার স্থান পরিদর্শন করেন → পরিচ্ছন্নতা কর্মী ও কম্প্যাক্টর ট্রাক পাঠিয়ে বর্জ্য অপসারণ → পরিষ্কার স্থানের ছবি আপলোড।',
                    sla: '২৪ ঘণ্টা',
                  },
                  {
                    code: 'DEPT-DRAIN',
                    titleBn: 'ড্রেনেজ, কালভার্ট ও জলাবদ্ধতা নিরসন',
                    howSolvedBn:
                      'বর্জ্য বিভাগ প্রথমে ড্রেনের মুখের আবর্জনা পরিষ্কার করে → ড্রেনেজ প্রকৌশলী ব্লকেজ খোলেন ও ভাঙা স্ল্যাব মেরামত করেন।',
                    sla: '৪৮ ঘণ্টা',
                  },
                  {
                    code: 'DEPT-LIGHT',
                    titleBn: 'সড়কবাতি (LED) ও বৈদ্যুতিক পোল মেরামত',
                    howSolvedBn:
                      'বৈদ্যুতিক লাইনম্যান সংযোগ ও সুইচ বোর্ড পরীক্ষা করেন → নষ্ট এলইডি বাল্ব বা ক্যাবল পরিবর্তন → রাতে বাতি জ্বলার ছবি যুক্ত করা হয়।',
                    sla: '২৪ ঘণ্টা',
                  },
                  {
                    code: 'DEPT-ROAD',
                    titleBn: 'রাস্তার গর্ত (Pothole) ও ফুটপাত সংস্কার',
                    howSolvedBn:
                      'পুরকৌশল প্রকৌশলী গর্তের মাপ ও ঝুঁকি যাচাই করেন → বিটুমিন কার্পেটিং দিয়ে সমতল মেরামত → রোলার কমপ্যাকশন শেষে ছবি জমা।',
                    sla: '৭২ ঘণ্টা',
                  },
                ].map((item) => {
                  const officer = OFFICER_DIRECTORY[item.code];
                  return (
                    <div
                      key={item.code}
                      className="bg-white/95 backdrop-blur-2xs border border-[#CBD5E1] rounded-lg p-5 flex flex-col justify-between space-y-4 shadow-2xs"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-2">
                          <span className="text-xs font-bold text-[#005b32]">
                            {officer.deptBn}
                          </span>
                          <span className="text-xs font-mono text-[#64748B]">
                            সময়সীমা: {item.sla}
                          </span>
                        </div>
                        <h3 className="text-base font-bold text-[#1E293B]">
                          {item.titleBn}
                        </h3>
                        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded p-3 text-xs space-y-0.5">
                          <div className="text-[#64748B]">
                            দায়িত্বপ্রাপ্ত কর্মকর্তা:
                          </div>
                          <div className="font-bold text-[#1E293B]">
                            {officer.nameBn}
                          </div>
                          <div className="text-[#64748B]">
                            {officer.designationBn} • {officer.roomBn}
                          </div>
                        </div>
                        <p className="text-xs text-[#64748B] leading-relaxed">
                          <strong className="text-[#1E293B]">
                            সমাধান প্রক্রিয়া:
                          </strong>{' '}
                          {item.howSolvedBn}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setLinkedCaseNumber(null);
                          setSelectedComplaintCategory(null);
                          setActiveTab('intake');
                        }}
                        className="w-full py-2 px-4 rounded border border-[#005b32] text-[#005b32] hover:bg-[#005b32] hover:text-white text-xs font-bold transition"
                      >
                        এই দপ্তরে অভিযোগ জানান
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Ward-wise Interactive Map */}
            <section className="space-y-3">
              <div>
                <span className="text-xs font-bold text-[#005b32]">
                  ভৌগোলিক তথ্যচিত্র (GIS Map)
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-[#1E293B]">
                  ওয়ার্ড ১ থেকে ৫-এর অভিযোগ ও পৌর সম্পদের অবস্থান
                </h2>
              </div>
              <WardInteractiveMap
                wards={snapshot.wards || []}
                assets={snapshot.assets || []}
                cases={snapshot.cases || []}
                selectedWardId={selectedWardId}
                onSelectWard={setSelectedWardId}
                onSelectCase={(caseNum) => {
                  setSelectedCaseNumber(caseNum);
                  setActiveTab('track');
                }}
              />
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB 2: AI ASSISTANT & COMPLAINT SUBMISSION                       */}
        {/* ================================================================ */}
        {activeTab === 'intake' && (
          <IntakeAndAssistantView
            snapshot={snapshot}
            activeRole="citizen"
            linkedCaseNumber={linkedCaseNumber}
            initialCategory={selectedComplaintCategory}
            onCaseCreated={(caseNum, updatedSnapshot) => {
              setSnapshot(updatedSnapshot);
              setSelectedCaseNumber(caseNum);
              setLinkedCaseNumber(null);
              setSelectedComplaintCategory(null);
              setActiveTab('track');
            }}
          />
        )}

        {/* ================================================================ */}
        {/* TAB 3: COMPLAINT TRACKING                                        */}
        {/* ================================================================ */}
        {activeTab === 'track' && (
          <CaseTrackingAndOrchestrationView
            snapshot={snapshot}
            activeRole="citizen"
            selectedCaseNumber={selectedCaseNumber}
            onSelectCaseNumber={setSelectedCaseNumber}
            onSnapshotUpdated={setSnapshot}
            onStartLinkedCase={(closedCaseNum) => {
              setLinkedCaseNumber(closedCaseNum);
              setSelectedComplaintCategory(null);
              setActiveTab('intake');
            }}
          />
        )}

        {/* ================================================================ */}
        {/* TAB 4: GOVERNMENT SERVICES & SERVICE DETAILS                     */}
        {/* ================================================================ */}
        {activeTab === 'services' && (
          <ServiceDiscoveryAndRagView
            snapshot={snapshot}
            onFileComplaint={() => {
              setLinkedCaseNumber(null);
              setSelectedComplaintCategory(null);
              setActiveTab('intake');
              scrollToTop();
            }}
            onOpenTrack={() => {
              setActiveTab('track');
              scrollToTop();
            }}
          />
        )}

        {/* ================================================================ */}
        {/* TAB 5: CITIZEN MY CASES, PROFILE, NOTIFICATIONS, APPEALS         */}
        {/* ================================================================ */}
        {activeTab === 'my_cases' && (
          <MyCasesView
            cases={
              authSession?.role === 'citizen' && authSession.uid
                ? cases.filter((c) => c.citizenUid === authSession.uid)
                : cases
            }
            reopenedCases={
              authSession?.role === 'citizen' && authSession.uid
                ? reopenedCases.filter((c) => c.citizenUid === authSession.uid)
                : reopenedCases
            }
            notifications={
              authSession?.role === 'citizen' && authSession.uid
                ? (snapshot.notifications || []).filter(
                    (n) => n.recipientRole === 'citizen' &&
                      n.recipientUid === authSession.uid &&
                      Boolean(n.caseNumber && cases.some((item) => item.caseNumber === n.caseNumber))
                  )
                : snapshot.notifications || []
            }
            loading={loading}
            authSession={authSession}
            onStartNewComplaint={() => {
              setLinkedCaseNumber(null);
              setSelectedComplaintCategory(null);
              setActiveTab('intake');
            }}
            onTrackCase={(caseNumber) => {
              setSelectedCaseNumber(caseNumber);
              setActiveTab('track');
            }}
          />
        )}
        {activeTab === 'about_help' && <AboutHelpView />}
      </main>
      <PublicFooter
        imageVersions={imageVersions}
        onSelectTab={setActiveTab}
        onStartNewComplaint={() => {
          setLinkedCaseNumber(null);
          setSelectedComplaintCategory(null);
          setActiveTab('intake');
        }}
        onRoleChange={handleRoleSwitch}
        onScrollTop={scrollToTop}
      />
      {/* Floating Bottom-to-Top Button at Bottom Right (civic-primary): stacked cleanly above AI Support on mobile */}
      {showScrollTop && (
        <div className="group fixed bottom-20 right-4 sm:bottom-22 sm:right-6 z-40 flex items-center">
          <span className="pointer-events-none mr-2.5 px-3 py-1.5 rounded-full bg-civic-primary text-white text-xs font-bold shadow-md border border-white/30 whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200">
            উপরে যান
          </span>
          <button
            type="button"
            onClick={scrollToTop}
            aria-label="উপরে ফিরে যান"
            title="উপরে ফিরে যান (Back to Top)"
            className="w-12 h-12 rounded-full bg-civic-primary hover:bg-civic-primary-dark text-white border-2 border-white shadow-lg flex items-center justify-center transition-transform duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-civic-primary cursor-pointer"
          >
            <ArrowUp className="w-5 h-5 shrink-0" />
          </button>
        </div>
      )}
    </div>
    </ImageVersionsContext.Provider>
  );
}
