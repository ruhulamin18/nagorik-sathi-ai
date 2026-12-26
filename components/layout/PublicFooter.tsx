'use client';

import React from 'react';
import Image from 'next/image';
import { Building2, Mail, PhoneCall } from 'lucide-react';
import type { ActiveRole, WorkspaceTab } from '@/components/nagorik/types';
import { getDynamicImageSrc } from '@/components/nagorik/design-system';

interface PublicFooterProps {
  imageVersions: Record<string, string>;
  onSelectTab: (tab: WorkspaceTab) => void;
  onStartNewComplaint: () => void;
  onRoleChange: (role: ActiveRole) => void;
  onScrollTop: () => void;
}

export default function PublicFooter({
  imageVersions,
  onSelectTab,
  onStartNewComplaint,
  onRoleChange,
  onScrollTop,
}: PublicFooterProps) {
  return (
    <footer className="relative z-20 overflow-hidden bg-[#00331b] text-white border-t-4 border-civic-primary mt-16">
      <Image
        src={getDynamicImageSrc('bg2.png', imageVersions)}
        alt=""
        fill
        className="object-cover object-bottom opacity-12 mix-blend-screen pointer-events-none select-none"
        referrerPolicy="no-referrer"
      />
      <div className="relative z-10 max-w-[1440px] mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-white/15">
          {/* Col 1 (4 Cols): Official Logo.png + Description */}
          <div className="lg:col-span-4 space-y-4">
            <button
              type="button"
              onClick={() => {
                onSelectTab('home');
                onScrollTop();
              }}
              aria-label="হোমপেজে ফিরে যান"
              className="bg-white px-4 py-2.5 rounded-lg inline-block shadow-xs cursor-pointer hover:opacity-95 transition focus:outline-none"
            >
              <Image
                src={getDynamicImageSrc('Logo.png', imageVersions)}
                alt="নাগরিক সাথী AI — নাগরিক সেবা সমন্বয় ও সমস্যা সমাধান প্ল্যাটফর্ম"
                width={230}
                height={54}
                className="h-12 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </button>
            <p className="text-xs text-white/95 leading-relaxed">
              নাগরিক অভিযোগ গ্রহণ, দপ্তরভিত্তিক স্বয়ংক্রিয় রাউটিং, আন্তঃবিভাগীয় উপ-কাজ সমন্বয় এবং সমাধানের প্রমাণ যাচাইয়ের সমন্বিত সরকারি ডিজিটাল সেবা প্ল্যাটফর্ম।
            </p>
            <div className="text-xs text-white/90 space-y-1 pt-1">
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-white shrink-0" />
                <span>আঞ্চলিক কার্যালয় (জোন-২), ওয়ার্ড ১–৫, ঢাকা</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-white shrink-0" />
                <span>support@nagoriksathi.gov.bd</span>
              </div>
            </div>
          </div>

          {/* Col 2 (3 Cols) */}
          <div className="lg:col-span-3 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/15 pb-1.5">
              নাগরিক পোর্টাল মেনু
            </h4>
            <ul className="space-y-2 text-xs text-white/90">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onStartNewComplaint();
                    onScrollTop();
                  }}
                  className="hover:underline transition"
                >
                  নতুন অভিযোগ জমা দিন
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('track');
                    onScrollTop();
                  }}
                  className="hover:underline transition"
                >
                  অভিযোগ ট্র্যাকিং ও প্রমাণ যাচাই
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('services');
                    onScrollTop();
                  }}
                  className="hover:underline transition"
                >
                  সরকারি সেবা তালিকা ও নির্দেশিকা
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('my_cases');
                    onScrollTop();
                  }}
                  className="hover:underline transition"
                >
                  আমার অভিযোগ, প্রোফাইল ও আপিল
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab('about_help');
                    onScrollTop();
                  }}
                  className="hover:underline transition"
                >
                  সহায়তা, প্রশ্নোত্তর ও যোগাযোগ
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3 (3 Cols) */}
          <div className="lg:col-span-3 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/15 pb-1.5">
              প্রাতিষ্ঠানিক কর্মক্ষেত্রসমূহ
            </h4>
            <ul className="space-y-2 text-xs text-white/90">
              <li>
                <button
                  type="button"
                  onClick={() => onRoleChange('ward_desk')}
                  className="hover:underline transition"
                >
                  হেল্পডেস্ক কর্মক্ষেত্র (Helpdesk Workspace)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onRoleChange('officer')}
                  className="hover:underline transition"
                >
                  বিভাগীয় কর্মকর্তা কর্মক্ষেত্র (Officer Workspace)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onRoleChange('supervisor')}
                  className="hover:underline transition"
                >
                  তদারকি কর্মকর্তা কর্মক্ষেত্র (Supervisor Workspace)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onRoleChange('admin')}
                  className="hover:underline transition"
                >
                  প্রশাসনিক ব্যবস্থাপনা কর্মক্ষেত্র (Admin Workspace)
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4 (2 Cols) */}
          <div className="lg:col-span-2 space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white border-b border-white/15 pb-1.5">
              জরুরি সহায়তা কেন্দ্র
            </h4>
            <div className="space-y-2 text-xs">
              <div className="bg-[#002413] border border-white/15 rounded p-2.5">
                <div className="text-white/90 text-[11px]">
                  পৌর সেবা কন্ট্রোল রুম
                </div>
                <div className="text-base font-bold text-white font-mono mt-0.5 flex items-center gap-1.5">
                  <PhoneCall className="w-3.5 h-3.5 text-white" />
                  <span>১৬১০৬</span>
                </div>
              </div>
              <div className="bg-[#002413] border border-white/15 rounded p-2.5">
                <div className="text-white/90 text-[11px]">
                  জাতীয় তথ্য ও জরুরি সেবা
                </div>
                <div className="text-base font-bold text-white font-mono mt-0.5">
                  ৩৩৩ / ৯৯৯
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/90">
          <div>
            © {new Date().getFullYear()} নাগরিক সাথী এআই — নাগরিক সেবা সমন্বয় ও সমস্যা সমাধান প্ল্যাটফর্ম।
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <span>নাগরিক সেবা সনদ</span>
            <span>•</span>
            <span>তথ্য গোপনীয়তা নীতি</span>
            <span>•</span>
            <span>প্রবেশগম্যতা মানদণ্ড</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
