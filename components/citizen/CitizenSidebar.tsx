'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import {
  Bell,
  BookOpen,
  BriefcaseBusiness,
  CheckCircle2,
  CircleHelp,
  FilePlus2,
  LayoutDashboard,
  LocateFixed,
  LogOut,
  PhoneCall,
  UserRound,
  X,
} from 'lucide-react';
import { CITIZEN_SUPPORT, toBanglaNumber } from '@/data/constants';

export type CitizenSection = 'overview' | 'cases' | 'submit' | 'track' | 'notifications' | 'profile' | 'help' | 'area';

interface CitizenSidebarProps {
  section: CitizenSection;
  collapsed: boolean;
  caseCount: number;
  unreadCount: number;
  mobileOpen: boolean;
  onSelect: (section: CitizenSection) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

const PRIMARY_ITEMS = [
  { id: 'overview', label: 'ওভারভিউ', icon: LayoutDashboard },
  { id: 'cases', label: 'আমার অভিযোগ', icon: BriefcaseBusiness },
  { id: 'submit', label: 'নতুন অভিযোগ', icon: FilePlus2 },
  { id: 'track', label: 'অভিযোগ ট্র্যাকিং', icon: CheckCircle2 },
] as const;

const SERVICE_ITEMS = [
  { id: 'notifications', label: 'বিজ্ঞপ্তি ও আপডেট', icon: Bell },
  { id: 'area', label: 'এলাকাভিত্তিক সেবা', icon: LocateFixed },
] as const;

const ACCOUNT_ITEMS = [
  { id: 'profile', label: 'প্রোফাইল ও সেটিংস', icon: UserRound },
  { id: 'help', label: 'সহায়তা ও হটলাইন', icon: CircleHelp },
] as const;

export default function CitizenSidebar({
  section,
  collapsed,
  caseCount,
  unreadCount,
  mobileOpen,
  onSelect,
  onCloseMobile,
  onLogout,
}: CitizenSidebarProps) {
  const drawerRef = useRef<HTMLElement | null>(null);
  const isCollapsed = collapsed && !mobileOpen;

  useEffect(() => {
    if (!mobileOpen) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusables = () => Array.from(drawerRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href]') || []);
    focusables()[0]?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseMobile();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      previouslyFocused?.focus();
    };
  }, [mobileOpen, onCloseMobile]);

  const renderGroup = (
    title: string,
    items: readonly { id: CitizenSection; label: string; icon: typeof LayoutDashboard }[],
  ) => (
    <section className={`space-y-1 ${title === 'অ্যাকাউন্ট ও সহায়তা' ? 'mt-auto border-t border-civic-border-soft pt-4' : ''}`} aria-label={title}>
      {!isCollapsed && <h2 className="mb-1.5 px-3 text-[11px] font-semibold tracking-wide text-civic-muted">{title}</h2>}
      {items.map(({ id, label, icon: Icon }) => {
        const active = section === id;
        const count = id === 'cases' ? caseCount : id === 'notifications' ? unreadCount : 0;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={active ? 'page' : undefined}
            aria-label={label}
            title={label}
            className={`group relative flex h-10 w-full items-center rounded-lg text-sm transition ${isCollapsed ? 'justify-center px-0 before:pointer-events-none before:absolute before:left-full before:top-1/2 before:z-50 before:ml-3 before:-translate-y-1/2 before:whitespace-nowrap before:rounded-md before:bg-civic-heading before:px-2 before:py-1 before:text-xs before:font-medium before:text-white before:opacity-0 before:shadow-lg before:transition-opacity before:content-[attr(aria-label)] group-hover:before:opacity-100 group-focus-visible:before:opacity-100' : 'gap-3 px-3'} ${active ? 'bg-civic-primary-soft font-semibold text-civic-primary' : 'text-civic-text hover:bg-civic-surface-muted hover:text-civic-heading'}`}
          >
            {active && <span aria-hidden="true" className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r-full bg-civic-primary" />}
            <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {!isCollapsed && <span className="min-w-0 flex-1 truncate text-left">{label}</span>}
            {!isCollapsed && count > 0 && <span className="rounded-full bg-civic-primary-soft px-2 py-0.5 text-[10px] font-semibold text-civic-primary">{toBanglaNumber(count)}</span>}
            {isCollapsed && id === 'notifications' && unreadCount > 0 && <span aria-label={`${toBanglaNumber(unreadCount)}টি অপঠিত`} className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-600 ring-2 ring-white" />}
          </button>
        );
      })}
    </section>
  );

  const navContent = (
    <>
      <nav aria-label="নাগরিক পোর্টাল নেভিগেশন" className={`flex min-h-0 flex-1 flex-col space-y-5 overflow-y-auto py-5 ${isCollapsed ? 'px-2' : 'px-3'}`}>
        {renderGroup('প্রধান কার্যক্রম', PRIMARY_ITEMS)}
        {renderGroup('সেবা ও তথ্য', SERVICE_ITEMS)}
        <Link href="/services" onClick={onCloseMobile} aria-label="সেবা নির্দেশিকা" title="সেবা নির্দেশিকা" className={`flex h-10 items-center rounded-lg text-sm text-civic-text hover:bg-civic-surface-muted hover:text-civic-heading ${isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'}`}>
          <BookOpen className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />{!isCollapsed && <span className="truncate">সেবা নির্দেশিকা</span>}
        </Link>
        {renderGroup('অ্যাকাউন্ট ও সহায়তা', ACCOUNT_ITEMS)}
        {isCollapsed ? (
          <Link href="/citizen?section=help" onClick={onCloseMobile} aria-label="হটলাইন ও সহায়তা" title="হটলাইন ও সহায়তা" className="mx-auto flex h-10 w-10 items-center justify-center rounded-lg text-civic-primary hover:bg-civic-primary-soft">
            <PhoneCall className="h-[18px] w-[18px]" aria-hidden="true" />
          </Link>
        ) : (
          <div className="rounded-xl border border-civic-primary/10 bg-civic-primary-soft/70 p-3 text-xs text-civic-primary-dark">
            <div className="font-semibold">জরুরি হটলাইন</div>
            <a href={`tel:${CITIZEN_SUPPORT.complaintHotline}`} className="mt-1 inline-flex items-center gap-1.5 font-bold">
              <PhoneCall className="h-3.5 w-3.5" aria-hidden="true" />
              {CITIZEN_SUPPORT.complaintHotline} · {CITIZEN_SUPPORT.nationalService} / {CITIZEN_SUPPORT.emergency}
            </a>
          </div>
        )}
      </nav>
      {mobileOpen && (
        <div className="shrink-0 border-t border-civic-border-soft p-3">
          <button type="button" onClick={onLogout} className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50">
            <LogOut className="h-[18px] w-[18px]" aria-hidden="true" />লগআউট
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      <aside aria-label="নাগরিক ড্যাশবোর্ড সাইডবার" style={{ left: 'max(24px, calc((100vw - 1440px) / 2 + 24px))' }} className={`fixed bottom-0 top-16 z-20 hidden shrink-0 flex-col border-r border-civic-border bg-white transition-[width] duration-200 ease-in-out lg:flex ${collapsed ? 'w-[72px]' : 'w-64'}`}>
        {navContent}
      </aside>
      <div aria-hidden="true" className={`hidden shrink-0 transition-[width] duration-200 ease-in-out lg:block ${collapsed ? 'w-[72px]' : 'w-64'}`} />
      {mobileOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 lg:hidden" onClick={onCloseMobile}>
          <aside id="citizen-mobile-menu" ref={drawerRef} role="dialog" aria-modal="true" aria-labelledby="citizen-mobile-menu-title" className="animate-[citizen-drawer-in_200ms_ease-out] flex h-full w-[min(20rem,88vw)] flex-col bg-white shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-civic-border-soft px-4">
              <Link href="/citizen" onClick={onCloseMobile} aria-label="নাগরিক পোর্টাল হোম" className="min-w-0"><Image src="/Images/Logo.png" alt="নাগরিক সাথী AI" width={250} height={58} className="h-9 w-auto object-contain" priority /></Link>
              <h2 id="citizen-mobile-menu-title" className="sr-only">নাগরিক পোর্টাল মেনু</h2>
              <button type="button" onClick={onCloseMobile} aria-label="মেনু বন্ধ করুন" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-civic-muted hover:bg-civic-surface"><X className="h-5 w-5" aria-hidden="true" /></button>
            </div>
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
