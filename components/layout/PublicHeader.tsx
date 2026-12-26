'use client';

import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { LogIn, LogOut } from 'lucide-react';
import { UserRound } from 'lucide-react';
import type { WorkspaceTab } from '@/components/nagorik/types';
import type { DemoAuthSession } from '@/lib/auth';
import { getDynamicImageSrc } from '@/components/nagorik/design-system';

export interface PublicNavLink {
  id: WorkspaceTab;
  label: string;
}

interface PublicHeaderProps {
  activeTab: WorkspaceTab;
  publicNavLinks: PublicNavLink[];
  authSession: DemoAuthSession | null;
  imageVersions: Record<string, string>;
  onSelectTab: (tab: WorkspaceTab) => void;
  onStartNewComplaint: () => void;
  onLogout: () => void;
  onScrollTop: () => void;
}

export default function PublicHeader({
  activeTab,
  publicNavLinks,
  authSession,
  imageVersions,
  onSelectTab,
  onStartNewComplaint,
  onLogout,
  onScrollTop,
}: PublicHeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-civic-border-soft shadow-2xs">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left Side: Official Logo.png Image */}
        <button
          type="button"
          onClick={() => {
            onSelectTab('home');
            onScrollTop();
          }}
          aria-label="হোমপেজে ফিরে যান"
          className="flex items-center text-left focus:outline-none shrink-0 cursor-pointer"
        >
          <Image
            src={getDynamicImageSrc('Logo.png', imageVersions)}
            alt="নাগরিক সাথী AI — নাগরিক সেবা সমন্বয় ও সমস্যা সমাধান প্ল্যাটফর্ম"
            width={250}
            height={58}
            className="h-10 sm:h-11 w-auto object-contain"
            priority
            referrerPolicy="no-referrer"
          />
        </button>

        {/* Center: Text-Only Navigation Links (No Icons, No Duplicate CTA) */}
        <nav className="hidden lg:flex items-center gap-1">
          {(authSession?.role === 'citizen'
            ? publicNavLinks.filter((item) => ['home', 'services', 'about_help'].includes(item.id)).slice(0, 3)
            : publicNavLinks).map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3.5 py-2 rounded-md text-sm font-bold transition relative ${
                  isActive
                    ? 'text-civic-primary bg-civic-primary/8 after:content-[""] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-0.5 after:bg-civic-primary'
                    : 'text-civic-text hover:text-civic-primary hover:bg-civic-surface'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Right Side: Auth Action + Primary Action Button ("নতুন অভিযোগ") */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {authSession ? (
            <div className="flex items-center gap-2 shrink-0">
              {authSession.role === 'citizen' ? <Link
                href="/citizen"
                title={authSession.designationBn}
                className="hidden sm:inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-civic-primary/20 bg-civic-primary-soft/70 px-2.5 py-1.5 text-xs font-semibold text-civic-primary-dark hover:bg-civic-primary-soft"
              ><UserRound className="h-4 w-4" aria-hidden="true" /><span>আমার ড্যাশবোর্ড</span></Link> : <button
                type="button"
                onClick={() => onSelectTab('my_cases')}
                title={authSession.designationBn}
                className="hidden sm:inline-flex items-center max-w-[140px] truncate px-2.5 py-1.5 rounded-md bg-civic-primary-soft/70 border border-civic-primary/20 text-xs font-semibold text-civic-primary-dark hover:bg-civic-primary-soft transition cursor-pointer"
              >
                <span className="truncate">{authSession.nameBn}</span>
              </button>}
              <button
                type="button"
                onClick={onLogout}
                aria-label="লগআউট করুন (Logout)"
                title={`${authSession.nameBn} — লগআউট করুন`}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-md border border-civic-border bg-white hover:bg-red-50 hover:border-red-300 hover:text-red-700 text-civic-text text-xs sm:text-sm font-bold transition cursor-pointer"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>লগআউট</span>
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              aria-label="প্রাতিষ্ঠানিক লগইন (Login)"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-md border border-civic-primary/30 bg-[#F3FAF5] hover:bg-civic-primary text-civic-primary hover:text-white text-xs sm:text-sm font-bold transition"
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>লগইন</span>
            </Link>
          )}

          <button
            type="button"
            onClick={onStartNewComplaint}
            className={`min-h-[38px] px-4 py-1.5 rounded-md text-xs sm:text-sm font-bold transition cursor-pointer ${
              activeTab === 'intake'
                ? 'bg-civic-primary-dark text-white ring-2 ring-civic-primary/30'
                : 'bg-civic-primary hover:bg-civic-primary-dark text-white'
            }`}
          >
            নতুন অভিযোগ
          </button>
        </div>
      </div>

      {/* Mobile Text-Only Navigation Bar */}
      <div className="lg:hidden bg-civic-surface border-t border-civic-border-soft px-4 py-1.5 flex items-center gap-2 overflow-x-auto">
        {publicNavLinks.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 rounded text-xs font-bold whitespace-nowrap transition ${
                isActive
                  ? 'bg-civic-primary text-white'
                  : 'bg-white border border-civic-border text-civic-text'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}
