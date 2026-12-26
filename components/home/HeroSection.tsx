'use client';

import React from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  Megaphone,
  PenLine,
  Search,
  Settings,
} from 'lucide-react';
import { getDynamicImageSrc } from '@/components/nagorik/design-system';
import { toBanglaNumber } from '@/data/constants';

interface HeroSectionProps {
  imageVersions: Record<string, string>;
  totalCasesCount: number;
  activeCasesCount: number;
  resolvedCount: number;
  overdueCount: number;
  quickSearchQuery: string;
  quickSearchError: string;
  onQuickSearchChange: (value: string) => void;
  onQuickSearchSubmit: (e: React.FormEvent) => void;
  onStartNewComplaint: () => void;
  onOpenTracking: () => void;
}

export default function HeroSection({
  imageVersions,
  totalCasesCount,
  activeCasesCount,
  resolvedCount,
  overdueCount,
  quickSearchQuery,
  quickSearchError,
  onQuickSearchChange,
  onQuickSearchSubmit,
  onStartNewComplaint,
  onOpenTracking,
}: HeroSectionProps) {
  return (
    <section
      aria-label="নাগরিক সাথী এআই প্রধান অংশ"
      className="relative rounded-2xl bg-gradient-to-br from-[#E8F5EC]/85 via-[#F3FAF5] to-[#E6F4F1]/80 border border-[#D5E8DC] p-3.5 sm:p-4 lg:p-5 shadow-xs overflow-hidden"
    >
      {/* Subtle Architectural Line-Art & Soft Wave Pattern Background */}
      <Image
        src={getDynamicImageSrc('bg2.png', imageVersions)}
        alt=""
        fill
        className="object-cover object-bottom opacity-20 pointer-events-none select-none"
        referrerPolicy="no-referrer"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-civic-primary/8 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-1/3 w-80 h-80 rounded-full bg-[#0891B2]/8 blur-3xl"
      />

      {/* Two-Column Hero Grid: Wider Left (~63%) & More Compact Right (~37%) */}
      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1.68fr_1fr] gap-4 sm:gap-5 items-stretch">
        {/* LEFT COLUMN (Wider Length, Lower Height): Hero Content + Custom Bangladesh Civic Illustration */}
        <div className="relative rounded-xl bg-[#F7FCF9] border border-[#CFE6D8] p-5 sm:px-7 sm:py-5 lg:px-8 lg:py-5 shadow-xs overflow-hidden flex flex-col justify-center">
          {/* Custom Generated Bangladesh Civic & National Memorial Illustration on Right Half */}
          <div
            className="absolute inset-y-0 right-0 w-[62%] sm:w-[55%] pointer-events-none select-none overflow-hidden"
            style={{
              WebkitMaskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 18%, rgba(0,0,0,0.88) 38%, rgba(0,0,0,1) 55%)',
              maskImage:
                'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 18%, rgba(0,0,0,0.88) 38%, rgba(0,0,0,1) 55%)',
            }}
          >
            <Image
              src={getDynamicImageSrc('hero_illustration.jpg', imageVersions)}
              alt="বাংলাদেশ আধুনিক নগর অবকাঠামো ও জাতীয় স্মৃতিসৌধ চিত্রায়ন"
              fill
              priority
              className="object-cover object-right opacity-95 sm:opacity-100"
              referrerPolicy="no-referrer"
            />
            {/* Soft White Left-Edge Blend Overlay */}
            <div
              className="absolute inset-y-0 left-0 w-2/5 bg-gradient-to-r from-[#F7FCF9] via-[#F7FCF9]/70 to-transparent"
              aria-hidden="true"
            />
          </div>

          {/* Foreground Hero Text & Actions */}
          <div className="relative z-10 max-w-2xl space-y-3 my-auto">
            {/* Small Professional Badge */}
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-civic-primary-soft border border-[#B9DFC7] text-civic-primary text-xs font-bold tracking-normal shadow-2xs">
              <span>
                ডিজিটাল পাবলিক ইনফ্রাস্ট্রাকচার • নাগরিক সেবা বাতায়ন
              </span>
            </div>

            {/* Main Bengali Heading */}
            <h1 className="text-xl sm:text-2xl lg:text-[29px] font-bold text-[#004D2A] leading-[1.32] tracking-normal">
              <span className="block text-[#172033]">
                নাগরিক সমস্যা সরাসরি জানান,
              </span>
              <span className="block text-civic-primary">
                দায়িত্বপ্রাপ্ত বিভাগ ও কর্মকর্তার কার্যক্রমের
              </span>
              <span className="inline-block text-civic-danger">
                অগ্রগতি যাচাই করুন
              </span>
            </h1>

            {/* Description */}
            <p className="text-xs sm:text-sm text-[#172033]/85 leading-[1.65] max-w-xl font-normal">
              বর্জ্য ব্যবস্থাপনা, ড্রেনেজ ও জলাবদ্ধতা, সড়কবাতি কিংবা
              রাস্তা সংস্কার—সহজ বাংলায় লিখে বা কণ্ঠস্বরের মাধ্যমে
              অভিযোগ জমা দিন এবং সমাধানের অগ্রগতি দেখুন।
            </p>

            {/* Secondary CTA Button (primary CTA lives once in the right complaint card) */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={onOpenTracking}
                className="px-4 py-2.5 rounded-lg bg-white/95 hover:bg-civic-primary-soft text-civic-primary-dark border border-civic-primary/40 font-bold text-xs sm:text-sm transition-colors flex items-center gap-2 shadow-2xs cursor-pointer"
              >
                <Search className="w-4 h-4 text-civic-primary shrink-0" />
                <span>অভিযোগ ট্র্যাকিং করুন</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (Narrower Length, Lower Height): Public Complaint Interaction Card */}
        <div className="bg-white rounded-xl border border-civic-border-soft p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3.5">
          {/* Top Area: Header + Primary Action + Tracking Search */}
          <div className="space-y-2.5">
            {/* Card Header */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-civic-primary-soft border border-[#C5E5D1] text-civic-primary flex items-center justify-center shrink-0">
                  <Megaphone className="w-4 h-4" />
                </div>
                <h2 className="text-base sm:text-[17px] font-bold text-[#172033]">
                  অভিযোগ জানান ও অগ্রগতি দেখুন
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-civic-muted leading-snug">
                লগইন ছাড়াই অভিযোগ জমা দিন এবং অভিযোগ নম্বর দিয়ে
                অগ্রগতি যাচাই করুন।
              </p>
            </div>

            {/* Primary Action Button */}
            <button
              type="button"
              onClick={onStartNewComplaint}
              className="w-full py-2 px-3.5 rounded-lg bg-civic-primary hover:bg-[#004D2A] text-white font-bold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <PenLine className="w-3.5 h-3.5 shrink-0" />
              <span>নতুন অভিযোগ জমা দিন</span>
            </button>

            {/* Complaint Tracking Input Form */}
            <form
              onSubmit={onQuickSearchSubmit}
              className="space-y-1.5"
              noValidate
            >
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-civic-primary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={quickSearchQuery}
                    onChange={(e) => onQuickSearchChange(e.target.value)}
                    placeholder="অভিযোগ নম্বর লিখুন (যেমন: NS-2026-1001)"
                    aria-label="অভিযোগ নম্বর লিখুন"
                    className="w-full pl-8 pr-2.5 py-2 rounded-lg bg-[#F7FAFC] border border-civic-border text-xs text-[#172033] placeholder:text-civic-muted focus:bg-white focus:outline-none focus:border-civic-primary focus:ring-1 focus:ring-civic-primary transition"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-civic-primary-soft hover:bg-[#D0ECDA] text-[#004D2A] border border-[#B5DEC4] font-bold text-xs transition-colors shrink-0 cursor-pointer"
                >
                  খুঁজুন
                </button>
              </div>

              {quickSearchError && (
                <p
                  role="alert"
                  className="text-[11px] text-civic-danger bg-[#FEF2F2] border border-[#FECACA] rounded-md px-2.5 py-1 font-medium"
                >
                  {quickSearchError}
                </p>
              )}
            </form>
          </div>

          {/* Divider */}
          <div className="border-t border-civic-border-soft pt-3 space-y-2">
            {/* Public Statistics Header with Explicit Demo Data Label */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#172033]">
                <BarChart3 className="w-3.5 h-3.5 text-civic-primary shrink-0" />
                <span>সাম্প্রতিক অভিযোগের সারসংক্ষেপ</span>
              </div>
              <span className="text-[10px] font-bold text-civic-primary bg-[#F3FAF5] border border-[#CBE5D4] px-2 py-0.5 rounded">
                সর্বশেষ ২৪ ঘণ্টা
              </span>
            </div>

            {/* Four Compact Public Statistic Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {/* 1. মোট অভিযোগ (Blue) */}
              <div className="rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] p-2 text-center space-y-0.5">
                <div className="w-6 h-6 rounded-md bg-white/80 text-[#1D4ED8] flex items-center justify-center mx-auto shadow-2xs">
                  <FileText className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm sm:text-base font-bold text-[#1E40AF] tabular-nums leading-tight">
                  {toBanglaNumber(totalCasesCount)}
                </div>
                <div className="text-[10px] font-bold text-[#1E3A8A]">
                  মোট অভিযোগ
                </div>
              </div>

              {/* 2. প্রক্রিয়াধীন (Orange) */}
              <div className="rounded-lg bg-[#FFFBEB] border border-[#FEF3C7] p-2 text-center space-y-0.5">
                <div className="w-6 h-6 rounded-md bg-white/80 text-[#D97706] flex items-center justify-center mx-auto shadow-2xs">
                  <Settings className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm sm:text-base font-bold text-[#B45309] tabular-nums leading-tight">
                  {toBanglaNumber(activeCasesCount)}
                </div>
                <div className="text-[10px] font-bold text-[#92400E]">
                  প্রক্রিয়াধীন
                </div>
              </div>

              {/* 3. সমাধান হয়েছে (Green) */}
              <div className="rounded-lg bg-[#F0FDF4] border border-[#DCFCE7] p-2 text-center space-y-0.5">
                <div className="w-6 h-6 rounded-md bg-white/80 text-[#15803D] flex items-center justify-center mx-auto shadow-2xs">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm sm:text-base font-bold text-[#15803D] tabular-nums leading-tight">
                  {toBanglaNumber(resolvedCount)}
                </div>
                <div className="text-[10px] font-bold text-[#166534]">
                  সমাধান হয়েছে
                </div>
              </div>

              {/* 4. সময়সীমা পার (Red) */}
              <div className="rounded-lg bg-[#FEF2F2] border border-[#FEE2E2] p-2 text-center space-y-0.5">
                <div className="w-6 h-6 rounded-md bg-white/80 text-[#DC2626] flex items-center justify-center mx-auto shadow-2xs">
                  <Clock className="w-3.5 h-3.5" />
                </div>
                <div className="text-sm sm:text-base font-bold text-civic-danger tabular-nums leading-tight">
                  {toBanglaNumber(overdueCount)}
                </div>
                <div className="text-[10px] font-bold text-[#991B1B]">
                  সময়সীমা পার
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
