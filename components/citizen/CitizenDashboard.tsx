'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowUpRight, Bell, BookOpen, BriefcaseBusiness, CheckCircle2, CircleHelp, FilePlus2, LayoutDashboard, LocateFixed, LogOut, Menu, Plus, Search, UserRound, X } from 'lucide-react';
import type { DemoAuthSession } from '@/lib/auth';
import type { PlatformSnapshot } from '@/components/nagorik/types';
import { logoutAuthSession } from '@/lib/auth';
import { CITIZEN_SUPPORT, toBanglaNumber, WORKSPACE_LABELS } from '@/data/constants';
import CitizenComplaintWizard from '@/components/citizen/CitizenComplaintWizard';
import CaseTrackingAndOrchestrationView from '@/components/nagorik/CaseTrackingAndOrchestrationView';
import { StatusBadge } from '@/components/nagorik/design-system';

type Section = 'overview' | 'cases' | 'submit' | 'track' | 'notifications' | 'profile' | 'help' | 'area';
const SECTIONS: Array<{ id: Section; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
  { id: 'cases', label: 'আমার অভিযোগ', icon: BriefcaseBusiness },
  { id: 'submit', label: 'নতুন অভিযোগ', icon: FilePlus2 },
  { id: 'track', label: 'অভিযোগ ট্র্যাকিং', icon: CheckCircle2 },
  { id: 'notifications', label: 'বিজ্ঞপ্তি ও আপডেট', icon: Bell },
  { id: 'profile', label: 'প্রোফাইল ও সেটিংস', icon: UserRound },
  { id: 'help', label: 'সহায়তা ও হটলাইন', icon: CircleHelp },
  { id: 'area', label: 'এলাকাভিত্তিক সেবা', icon: LocateFixed },
];
const EMPTY_SNAPSHOT: PlatformSnapshot = {
  users: [], roles: [], wards: [], departments: [], assets: [], responsibilityRules: [], slaRules: [], services: [], governmentDocuments: [], cases: [], caseTasks: [], caseEvents: [], evidence: [], routingReviews: [], duplicateCandidates: [], feedbackAppeals: [], notifications: [], auditLogs: [], integrationLogs: [], researchEvaluations: [], lastSyncedAt: '',
};

export default function CitizenDashboard({ initialSection }: { initialSection: string }) {
  const router = useRouter();
  const [section, setSection] = useState<Section>(SECTIONS.some((item) => item.id === initialSection) ? initialSection as Section : 'overview');
  const [session, setSession] = useState<DemoAuthSession | null>(null);
  const [snapshot, setSnapshot] = useState<PlatformSnapshot>(EMPTY_SNAPSHOT);
  const [loading, setLoading] = useState(true);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [caseStatusFilter, setCaseStatusFilter] = useState<'all' | 'active' | 'resolved' | 'appeal'>('all');
  const [caseSort, setCaseSort] = useState<'newest' | 'oldest'>('newest');
  const [phone, setPhone] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [profileName, setProfileName] = useState('');
  const [contactPreference, setContactPreference] = useState<'Web + SMS' | 'Web Portal Only'>('Web + SMS');
  const [readNotificationIds, setReadNotificationIds] = useState<number[]>([]);
  const [loadError, setLoadError] = useState('');
  const drawerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusables = () => Array.from(drawerRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])') || []);
    focusables()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); setMobileNavOpen(false); return; }
      if (event.key !== 'Tab') return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('keydown', onKeyDown); previouslyFocused?.focus(); };
  }, [mobileNavOpen]);
  const [selectedCase, setSelectedCase] = useState('');
  const [trackingQuery, setTrackingQuery] = useState('');
  const [trackingError, setTrackingError] = useState('');
  const [selectedWardId, setSelectedWardId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
    const [sessionResponse, platformResponse] = await Promise.all([
      fetch('/api/auth', { cache: 'no-store' }),
      fetch('/api/platform', { cache: 'no-store' }),
    ]);
    const sessionData = await sessionResponse.json();
    const platformData = await platformResponse.json();
    if (!sessionResponse.ok || sessionData.session?.role !== 'citizen') {
      router.replace('/login');
      return;
    }
    setSession(sessionData.session as DemoAuthSession);
    setProfileName(sessionData.session.nameBn || '');
    if (platformResponse.ok) {
      setSnapshot(platformData as PlatformSnapshot);
      const user = (platformData.users as PlatformSnapshot['users']).find((item) => item.uid === sessionData.session.uid);
      setPhone(user?.phone || sessionData.session.phone || '');
      setSelectedWardId(user?.wardId || '');
      setContactPreference(user?.contactPreference === 'Web Portal Only' ? 'Web Portal Only' : 'Web + SMS');
    } else setLoadError(platformData.error || 'তথ্য লোড করা যায়নি।');
    setLoading(false);
    } catch {
      setLoadError('সার্ভারের সঙ্গে সংযোগ করা যায়নি। আবার চেষ্টা করুন।');
      setLoading(false);
    }
  }, [router]);

  useEffect(() => { void loadData(); }, [loadData]);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (section === 'overview') url.searchParams.delete('section');
    else url.searchParams.set('section', section);
    window.history.replaceState({}, '', url.pathname + url.search);
  }, [section]);

  const ownCases = useMemo(() => snapshot.cases.filter((item) => item.citizenUid === session?.uid), [snapshot.cases, session?.uid]);
  const filteredCases = [...ownCases].filter((item) => {
    const matchesSearch = `${item.caseNumber} ${item.title} ${item.category} ${item.wardId}`.toLowerCase().includes(search.toLowerCase());
    const resolved = item.status === 'Resolved' || item.status === 'Closed';
    const matchesStatus = caseStatusFilter === 'all' || (caseStatusFilter === 'resolved' && resolved) || (caseStatusFilter === 'active' && !resolved && item.status !== 'Reopened') || (caseStatusFilter === 'appeal' && item.status === 'Reopened');
    return matchesSearch && matchesStatus;
  }).sort((left, right) => {
    const direction = caseSort === 'newest' ? -1 : 1;
    return direction * (new Date(left.createdAt || 0).getTime() - new Date(right.createdAt || 0).getTime());
  });
  const resolvedCount = ownCases.filter((item) => item.status === 'Resolved' || item.status === 'Closed').length;
  const reopenedCount = ownCases.filter((item) => item.status === 'Reopened').length;
  const activeCount = ownCases.length - resolvedCount;
  const unreadCount = snapshot.notifications.filter((item) => !item.isRead && !readNotificationIds.includes(item.id)).length;
  const recentCases = [...ownCases].sort((left, right) => new Date(right.createdAt || 0).getTime() - new Date(left.createdAt || 0).getTime()).slice(0, 4);

  const selectSection = (nextSection: Section) => {
    setSection(nextSection);
    setMobileNavOpen(false);
  };
  const handleLogout = async () => {
    await logoutAuthSession();
    router.replace('/login');
  };
  const handleProfileSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileMessage('');
    const wardId = selectedWardId || snapshot.users.find((item) => item.uid === session?.uid)?.wardId || snapshot.wards[0]?.wardId || '';
    const response = await fetch('/api/citizen/profile', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: profileName, phone, wardId, contactPreference }) });
    const data = await response.json();
    if (!response.ok) { setProfileMessage(data.error || 'সংরক্ষণ করা যায়নি।'); return; }
    setPhone(data.phone);
    setProfileName(data.name);
    setSelectedWardId(data.wardId);
    setSession((current) => current ? { ...current, nameBn: data.name, phone: data.phone } : current);
    setProfileMessage('প্রোফাইল সংরক্ষণ হয়েছে।');
  };
  const onCaseCreated = async (caseNumber: string) => {
    await loadData();
    setSelectedCase(caseNumber);
    setSection('cases');
  };
  const openTrackingResult = () => {
    const found = ownCases.find((item) => item.caseNumber.toLowerCase() === trackingQuery.trim().toLowerCase());
    if (!found) { setTrackingError('এই নম্বরে আপনার কোনো অভিযোগ পাওয়া যায়নি।'); return; }
    setTrackingError('');
    setSelectedCase(found.caseNumber);
    setSection('track');
  };
  const getCaseProgress = (caseNumber: string, status: string) => {
    const tasks = snapshot.caseTasks.filter((task) => task.caseNumber === caseNumber);
    if (tasks.length) return Math.round((tasks.filter((task) => ['Completed', 'Verified'].includes(task.status)).length / tasks.length) * 100);
    if (status === 'Resolved' || status === 'Closed') return 100;
    if (status === 'Resolution submitted') return 85;
    if (status === 'In progress') return 65;
    if (status === 'Assigned') return 40;
    if (status === 'Reopened') return 50;
    if (status === 'Under review') return 25;
    return 10;
  };

  const navButtons = SECTIONS.map(({ id, label, icon: Icon }) => (
    <button key={id} type="button" onClick={() => selectSection(id)} aria-current={section === id ? 'page' : undefined} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${section === id ? 'bg-civic-primary text-white' : 'text-civic-text hover:bg-civic-primary-soft/50'}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />{label}
    </button>
  ));

  return (
    <div className="min-h-screen bg-civic-surface pb-28 text-civic-text">
      <header className="sticky top-0 z-30 border-b border-civic-border-soft bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="rounded-lg p-2 hover:bg-civic-surface lg:hidden" onClick={() => setMobileNavOpen((open) => !open)} aria-label="নেভিগেশন খুলুন" aria-expanded={mobileNavOpen}><Menu className="h-5 w-5" /></button>
            <Link href="/" className="truncate text-base font-bold text-civic-primary sm:text-lg">নাগরিক সাথী AI</Link>
            <span className="hidden rounded-full bg-civic-primary-soft px-2.5 py-1 text-xs font-semibold text-civic-primary sm:inline-flex">নাগরিক পোর্টাল</span>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => selectSection('notifications')} aria-label={`বিজ্ঞপ্তি, অপঠিত ${unreadCount}`} className="relative rounded-lg p-2 text-civic-muted hover:bg-civic-primary-soft hover:text-civic-primary"><Bell className="h-5 w-5" />{unreadCount > 0 && <span className="absolute right-1 top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-rose-600" />}</button>
            <span className="hidden max-w-36 truncate text-sm font-semibold sm:inline">{session?.nameBn}</span>
            <Link href="/" className="hidden rounded-md px-3 py-2 text-xs font-semibold text-civic-primary hover:bg-civic-primary-soft sm:inline-flex">পাবলিক পোর্টাল</Link>
            <button type="button" onClick={() => selectSection('submit')} aria-label="নতুন অভিযোগ জানান" className="inline-flex min-h-10 items-center gap-1 rounded-md bg-civic-primary px-2.5 py-2 text-xs font-bold text-white hover:bg-civic-primary-dark"><Plus className="h-4 w-4 sm:hidden" /><span className="hidden sm:inline">নতুন অভিযোগ</span></button>
            <button type="button" onClick={() => void handleLogout()} className="flex items-center gap-1 rounded-md border border-civic-border px-2.5 py-2 text-xs font-semibold hover:border-red-300 hover:text-red-700" aria-label="লগআউট"><LogOut className="h-4 w-4" /><span className="hidden sm:inline">লগআউট</span></button>
          </div>
        </div>
      </header>
      <div className="mx-auto flex max-w-[1440px] gap-6 px-4 sm:px-6">
        <aside className="sticky top-20 hidden h-[calc(100vh-6rem)] w-60 shrink-0 flex-col gap-1 self-start border-r border-civic-border-soft py-6 pr-4 lg:flex" aria-label="নাগরিক ড্যাশবোর্ড নেভিগেশন">{navButtons}</aside>
        {mobileNavOpen && <div className="fixed inset-0 z-40 bg-slate-900/40 lg:hidden" onClick={() => setMobileNavOpen(false)}><nav ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="citizen-mobile-menu-title" className="h-full w-72 space-y-1 overflow-y-auto bg-white p-4 shadow-xl" onClick={(event) => event.stopPropagation()}><div className="mb-3 flex items-center justify-between"><strong id="citizen-mobile-menu-title">মেনু</strong><button type="button" onClick={() => setMobileNavOpen(false)} aria-label="মেনু বন্ধ করুন"><X className="h-5 w-5" /></button></div>{navButtons}</nav></div>}
        <main className="min-w-0 flex-1 py-5 sm:py-7" id="main-content">
          {loading ? <div role="status" aria-label="ড্যাশবোর্ড লোড হচ্ছে" className="space-y-4"><div className="h-48 animate-pulse rounded-2xl bg-civic-border-soft" /><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-white" />)}</div></div> : <>
            {loadError && <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><span>{loadError}</span><button type="button" onClick={() => void loadData()} className="rounded-md border border-red-300 bg-white px-3 py-1.5 font-semibold">আবার চেষ্টা করুন</button></div>}
            {section === 'overview' && <div className="space-y-5">
              <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-civic-primary to-civic-primary-dark p-5 text-white shadow-sm sm:p-7"><span aria-hidden="true" className="pointer-events-none absolute -right-10 -top-12 h-48 w-48 rounded-full border border-white/15" /><span aria-hidden="true" className="pointer-events-none absolute -right-4 -top-6 h-36 w-36 rounded-full border border-white/10" /><div className="relative flex flex-col gap-5"><div className="flex flex-wrap items-start justify-between gap-4"><div><span className="inline-flex rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold">নাগরিক সাথী · নাগরিক পোর্টাল</span><h1 className="mt-3 text-xl font-bold sm:text-2xl">স্বাগতম, {session?.nameBn}</h1><p className="mt-1 text-sm text-white/85">আপনার এলাকার সমস্যা জানান, সমাধানের অগ্রগতি দেখুন এবং কাজের প্রমাণ যাচাই করুন।</p></div><button type="button" onClick={() => selectSection('submit')} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-white px-4 font-bold text-civic-primary shadow-sm hover:bg-civic-primary-soft"><Plus className="h-4 w-4" />নতুন অভিযোগ জানান</button></div><form onSubmit={(event) => { event.preventDefault(); openTrackingResult(); }} className="flex max-w-xl gap-2 rounded-xl border border-white/25 bg-white/10 p-1.5"><label className="flex min-w-0 flex-1 items-center gap-2 px-2"><Search className="h-4 w-4 shrink-0 text-white/80" /><span className="sr-only">ট্র্যাকিং নম্বর</span><input value={trackingQuery} onChange={(event) => { setTrackingQuery(event.target.value); setTrackingError(''); }} placeholder="কেস নম্বর খুঁজুন, যেমন NS-2026-1001" className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-white/70" /></label><button type="submit" className="rounded-lg bg-white px-3 py-2 text-sm font-bold text-civic-primary">খুঁজুন</button></form>{trackingError && <p role="alert" className="text-xs text-white">{trackingError}</p>}<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[['মোট অভিযোগ', ownCases.length], ['চলমান কার্যক্রম', activeCount], ['সফল সমাধান', resolvedCount], ['আপিল / পুনরায় খোলা', reopenedCount]].map(([label, value]) => <div key={String(label)} className="rounded-xl border border-white/20 bg-white/10 px-3 py-2.5"><div className="text-[11px] text-white/80">{label}</div><div className="mt-0.5 text-xl font-bold">{toBanglaNumber(value as number)}</div></div>)}</div></div></section>
              <section aria-label="দ্রুত প্রবেশাধিকার" className="space-y-3"><div><div className="text-[11px] font-bold tracking-wide text-civic-muted">দ্রুত প্রবেশাধিকার</div><div className="flex items-end justify-between gap-3"><h2 className="text-lg font-bold text-civic-heading">আপনার প্রয়োজনীয় নাগরিক সেবা</h2><span className="hidden text-xs text-civic-muted sm:block">এক ক্লিকে প্রবেশ করুন</span></div></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">{[
                { title: 'নতুন অভিযোগ', desc: 'ছবি ও অবস্থানসহ রিপোর্ট', icon: FilePlus2, action: () => selectSection('submit') },
                { title: 'আমার অভিযোগ', desc: 'স্ট্যাটাস ও টাইমলাইন', icon: BriefcaseBusiness, action: () => selectSection('cases') },
                { title: 'এলাকাভিত্তিক সেবা', desc: 'ওয়ার্ড ও সেবার তথ্য', icon: LocateFixed, action: () => selectSection('area') },
                { title: 'সেবা নির্দেশিকা', desc: 'সেবা ও নাগরিক চার্টার', icon: BookOpen, action: () => router.push('/services') },
                { title: 'বিজ্ঞপ্তি', desc: 'আপডেট ও সময়সীমা বার্তা', icon: Bell, action: () => selectSection('notifications') },
                { title: 'আমার প্রোফাইল', desc: 'অ্যাকাউন্ট ও সেটিংস', icon: UserRound, action: () => selectSection('profile') },
              ].map(({ title, desc, icon: Icon, action }) => <button key={title} type="button" onClick={action} className="group min-h-32 rounded-2xl border border-civic-border bg-white p-3 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-civic-primary/40 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-civic-primary"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-civic-primary-soft text-civic-primary"><Icon className="h-5 w-5" /></span><span className="mt-3 flex items-center justify-between gap-1 text-sm font-bold text-civic-heading">{title}<ArrowUpRight className="h-4 w-4 shrink-0 text-civic-muted group-hover:text-civic-primary" /></span><span className="mt-0.5 block text-[11px] text-civic-muted">{desc}</span></button>)}</div></section>
              <section className="space-y-3"><div className="flex items-end justify-between gap-2"><div><div className="text-[11px] font-bold tracking-wide text-civic-muted">সাম্প্রতিক কার্যক্রম</div><h2 className="text-lg font-bold text-civic-heading">আমার সাম্প্রতিক অভিযোগসমূহ</h2></div><button type="button" onClick={() => selectSection('cases')} className="text-xs font-bold text-civic-primary">সবগুলো দেখুন ({toBanglaNumber(ownCases.length)}) →</button></div>{recentCases.length ? <div className="grid gap-3 lg:grid-cols-2">{recentCases.map((item) => { const progress = getCaseProgress(item.caseNumber, item.status); return <article key={item.caseNumber} className="rounded-2xl border border-civic-border bg-white p-4 shadow-sm transition hover:shadow-md"><div className="flex items-start justify-between gap-2"><span className="rounded-md bg-civic-surface px-2 py-1 font-mono text-xs font-bold text-civic-primary">#{item.caseNumber}</span><div className="flex flex-wrap justify-end gap-1"><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${item.severity === 'High' || item.severity === 'Emergency' ? 'bg-amber-100 text-amber-900' : item.severity === 'Medium' ? 'bg-orange-100 text-orange-900' : 'bg-sky-100 text-sky-900'}`}>{item.severity === 'High' ? 'উচ্চ' : item.severity === 'Emergency' ? 'জরুরি' : item.severity === 'Medium' ? 'মাঝারি' : 'সাধারণ'}</span><StatusBadge status={item.status} /></div></div><h3 className="mt-3 line-clamp-2 font-bold text-civic-heading">{item.title}</h3><div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-civic-muted"><span className="inline-flex items-center gap-1"><LocateFixed className="h-3.5 w-3.5" />{item.landmark || snapshot.wards.find((ward) => ward.wardId === item.wardId)?.nameBn || item.wardId}</span><span>{item.createdAt ? toBanglaNumber(new Date(item.createdAt).toLocaleDateString('bn-BD')) : ''}</span></div><div className="mt-4"><div className="mb-1 flex justify-between text-xs"><span>কার্যক্রমের অগ্রগতি</span><span className="font-semibold">{toBanglaNumber(progress)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-civic-surface-muted"><div className="h-full rounded-full bg-civic-primary transition-all" style={{ width: `${progress}%` }} /></div></div><button type="button" onClick={() => { setSelectedCase(item.caseNumber); selectSection('track'); }} className="mt-4 flex w-full items-center justify-between border-t border-civic-border-soft pt-3 text-xs font-bold text-civic-primary">টাইমলাইন ও সমাধানের প্রমাণ <ArrowUpRight className="h-4 w-4" /></button></article>; })}</div> : <div className="rounded-2xl border border-dashed border-civic-border bg-white p-8 text-center"><BriefcaseBusiness className="mx-auto h-8 w-8 text-civic-primary" /><h3 className="mt-2 font-bold">আপনার প্রথম অভিযোগ জমা দিন</h3><p className="mt-1 text-sm text-civic-muted">জমা দেওয়ার পর এখানেই অগ্রগতি দেখতে পারবেন।</p><button type="button" onClick={() => selectSection('submit')} className="mt-4 rounded-lg bg-civic-primary px-4 py-2 font-bold text-white">নতুন অভিযোগ জানান</button></div>}</section>
            </div>}
            {section === 'cases' && <section className="space-y-4"><div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="text-xl font-bold">আমার অভিযোগ</h1><p className="text-sm text-civic-muted">আপনার অ্যাকাউন্টের {toBanglaNumber(ownCases.length)}টি অভিযোগ।</p></div><label className="text-xs font-semibold">ক্রম<input type="checkbox" checked={caseSort === 'oldest'} onChange={(event) => setCaseSort(event.target.checked ? 'oldest' : 'newest')} className="ml-2 accent-civic-primary" />পুরোনো আগে</label></div><label className="block"><span className="sr-only">অভিযোগ খুঁজুন</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="নম্বর, শিরোনাম বা ওয়ার্ড দিয়ে খুঁজুন" className="w-full rounded-lg border border-civic-border bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-civic-primary" /></label><div className="flex flex-wrap gap-2">{([['all', 'সব'], ['active', 'চলমান'], ['resolved', 'সমাধানকৃত'], ['appeal', 'আপিল']] as const).map(([value, label]) => <button key={value} type="button" onClick={() => setCaseStatusFilter(value)} aria-pressed={caseStatusFilter === value} className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${caseStatusFilter === value ? 'border-civic-primary bg-civic-primary text-white' : 'border-civic-border bg-white text-civic-text'}`}>{label}</button>)}</div><div className="overflow-hidden rounded-xl border border-civic-border-soft bg-white">{filteredCases.length ? filteredCases.map((item) => <article key={item.caseNumber} className="flex flex-wrap items-center justify-between gap-3 border-b border-civic-border-soft p-4 last:border-b-0"><div><div className="font-semibold">{item.title}</div><div className="mt-1 flex flex-wrap gap-2 text-xs text-civic-muted"><span className="font-mono">{item.caseNumber}</span><span>{item.category}</span><span>{item.primaryDepartmentId}</span>{item.createdAt && <span>{toBanglaNumber(new Date(item.createdAt).toLocaleDateString('bn-BD'))}</span>}<span>{item.isOverdue ? 'সময়সীমা পেরিয়েছে' : `সময়সীমা ${toBanglaNumber(item.slaHours)} ঘণ্টা`}</span></div></div><div className="flex items-center gap-3"><StatusBadge status={item.status} /><button type="button" onClick={() => { setSelectedCase(item.caseNumber); selectSection('track'); }} className="rounded border border-civic-border px-3 py-1.5 text-xs font-semibold text-civic-primary">বিস্তারিত</button></div></article>) : <div className="p-8 text-center"><p className="font-semibold">কোনো অভিযোগ পাওয়া যায়নি</p><button type="button" onClick={() => selectSection('submit')} className="mt-3 rounded-md bg-civic-primary px-4 py-2 text-sm font-bold text-white">নতুন অভিযোগ জমা দিন</button></div>}</div></section>}
            {section === 'submit' && <section><h1 className="mb-4 text-xl font-bold">নতুন অভিযোগ জানান</h1><CitizenComplaintWizard snapshot={snapshot} citizenName={session?.nameBn || ''} citizenPhone={phone} contactPreference={contactPreference} onComplete={(caseNumber) => void onCaseCreated(caseNumber)} /></section>}
            {section === 'track' && <section><h1 className="mb-4 text-xl font-bold">অভিযোগ ট্র্যাকিং</h1><CaseTrackingAndOrchestrationView snapshot={snapshot} activeRole="citizen" selectedCaseNumber={selectedCase || ownCases[0]?.caseNumber || ''} onSelectCaseNumber={setSelectedCase} onSnapshotUpdated={setSnapshot} onStartLinkedCase={() => selectSection('submit')} /></section>}
            {section === 'notifications' && <section className="rounded-2xl border border-civic-border-soft bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h1 className="text-xl font-bold">বিজ্ঞপ্তি ও আপডেট</h1>{unreadCount > 0 && <button type="button" onClick={() => setReadNotificationIds(snapshot.notifications.map((item) => item.id))} className="rounded-lg border border-civic-border px-3 py-2 text-xs font-semibold">সব পড়া হয়েছে চিহ্নিত করুন</button>}</div>{snapshot.notifications.length ? snapshot.notifications.map((item) => { const isUnread = !item.isRead && !readNotificationIds.includes(item.id); return <button key={item.id} type="button" onClick={() => { if (isUnread) setReadNotificationIds((current) => [...current, item.id]); if (item.caseNumber) { setSelectedCase(item.caseNumber); setSection('track'); } }} className="flex w-full items-start gap-3 border-t border-civic-border-soft py-4 text-left"><span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${isUnread ? 'bg-civic-primary' : 'bg-civic-border'}`} aria-label={isUnread ? 'অপঠিত' : 'পঠিত'} /><span className="min-w-0 flex-1"><span className="block font-semibold">{item.titleBn}</span><span className="mt-1 block text-sm text-civic-muted">{item.messageBn}</span>{item.caseNumber && <span className="mt-2 inline-block font-mono text-xs text-civic-primary">{item.caseNumber}</span>}</span><ArrowUpRight className="h-4 w-4 shrink-0 text-civic-muted" /></button>; }) : <p className="py-6 text-sm text-civic-muted">আপনার জন্য নতুন কোনো বিজ্ঞপ্তি নেই।</p>}</section>}
            {section === 'profile' && <section className="max-w-2xl rounded-2xl border border-civic-border-soft bg-white p-5"><h1 className="mb-4 text-xl font-bold">প্রোফাইল ও সেটিংস</h1><dl className="grid gap-3 text-sm sm:grid-cols-2"><div><dt className="text-xs text-civic-muted">ইমেইল</dt><dd className="font-mono">{session?.email}</dd></div><div><dt className="text-xs text-civic-muted">অ্যাকাউন্ট</dt><dd>যাচাইকৃত নাগরিক</dd></div><div><dt className="text-xs text-civic-muted">নিজের অভিযোগ</dt><dd>{toBanglaNumber(ownCases.length)}টি</dd></div></dl><form onSubmit={(event) => void handleProfileSave(event)} className="mt-5 space-y-3"><label className="block text-sm font-semibold">নাম<input value={profileName} onChange={(event) => setProfileName(event.target.value)} className="mt-1 block w-full rounded-lg border border-civic-border px-3 py-2 font-normal" required minLength={2} maxLength={80} /></label><label className="block text-sm font-semibold">মোবাইল নম্বর<input value={phone} onChange={(event) => setPhone(event.target.value)} inputMode="numeric" placeholder="01XXXXXXXXX" className="mt-1 block w-full rounded-lg border border-civic-border px-3 py-2 font-normal" /></label><label className="block text-sm font-semibold">ওয়ার্ড<select value={selectedWardId || snapshot.wards[0]?.wardId || ''} onChange={(event) => setSelectedWardId(event.target.value)} className="mt-1 block w-full rounded-lg border border-civic-border bg-white px-3 py-2 font-normal">{snapshot.wards.map((ward) => <option key={ward.wardId} value={ward.wardId}>{ward.nameBn}</option>)}</select></label><label className="block text-sm font-semibold">বিজ্ঞপ্তির মাধ্যম<select value={contactPreference} onChange={(event) => setContactPreference(event.target.value as 'Web + SMS' | 'Web Portal Only')} className="mt-1 block w-full rounded-lg border border-civic-border bg-white px-3 py-2 font-normal"><option value="Web + SMS">ওয়েব পোর্টাল ও এসএমএস</option><option value="Web Portal Only">শুধু ওয়েব পোর্টাল</option></select></label><button type="submit" className="rounded-md bg-civic-primary px-4 py-2 text-sm font-bold text-white">সংরক্ষণ করুন</button>{profileMessage && <p role="status" className="text-sm text-civic-primary">{profileMessage}</p>}</form></section>}
            {section === 'help' && <section className="rounded-xl border border-civic-border-soft bg-white p-5"><h1 className="text-xl font-bold">সহায়তা ও হটলাইন</h1><p className="mt-2 text-sm text-civic-muted">অভিযোগ ও নাগরিক সেবার জন্য নিচের নম্বরগুলোতে যোগাযোগ করুন।</p><div className="mt-4 grid gap-3 sm:grid-cols-3">{[['অভিযোগ হেল্পডেস্ক', CITIZEN_SUPPORT.complaintHotline], ['জাতীয় সেবা', CITIZEN_SUPPORT.nationalService], ['জরুরি সেবা', CITIZEN_SUPPORT.emergency]].map(([label, number]) => <a key={label} href={`tel:${number}`} className="rounded-lg border border-civic-border-soft p-4"><span className="block text-xs text-civic-muted">{label}</span><strong className="mt-1 block text-lg text-civic-primary">{number}</strong></a>)}</div><Link href="/help" className="mt-4 inline-flex rounded-md border border-civic-border px-4 py-2 text-sm font-semibold text-civic-primary">সহায়তা কেন্দ্র</Link></section>}
            {section === 'area' && <section className="rounded-2xl border border-civic-border-soft bg-white p-5"><h1 className="text-xl font-bold">এলাকাভিত্তিক সেবা</h1><p className="mt-1 text-sm text-civic-muted">আপনার ওয়ার্ডের নাগরিক সেবা ও যোগাযোগের তথ্য।</p><label className="mt-4 block max-w-md text-sm font-semibold">ওয়ার্ড<select value={selectedWardId || snapshot.users.find((item) => item.uid === session?.uid)?.wardId || ownCases[0]?.wardId || ''} onChange={(event) => setSelectedWardId(event.target.value)} className="mt-1 block w-full rounded-lg border border-civic-border bg-white px-3 py-2">{snapshot.wards.map((ward) => <option key={ward.wardId} value={ward.wardId}>{ward.nameBn}</option>)}</select></label>{(() => { const ward = snapshot.wards.find((item) => item.wardId === (selectedWardId || snapshot.users.find((user) => user.uid === session?.uid)?.wardId || ownCases[0]?.wardId)); return ward ? <div className="mt-4 grid gap-3 md:grid-cols-2"><article className="rounded-xl bg-civic-surface p-4"><h2 className="font-bold">{ward.nameBn}</h2><p className="mt-2 text-sm">{ward.councillorOffice}</p><p className="mt-1 text-sm">যোগাযোগ: {ward.deskContact}</p><p className="mt-1 text-xs text-civic-muted">কার্যদিবস: {snapshot.departments[0]?.operatingHours || 'অফিস সময়ে'}</p></article><article className="rounded-xl bg-civic-surface p-4"><h2 className="font-bold">এলাকার সেবা</h2><ul className="mt-2 space-y-1 text-sm">{snapshot.departments.slice(0, 5).map((department) => <li key={department.deptId}>{department.nameBn}</li>)}</ul><Link href="/services" className="mt-3 inline-flex text-sm font-bold text-civic-primary">সেবা নির্দেশিকা দেখুন →</Link></article></div> : <p className="mt-4 text-sm text-civic-muted">ওয়ার্ডের তথ্য পাওয়া যায়নি।</p>; })()}</section>}
          </>}
        </main>
      </div>
    </div>
  );
}
