'use client';

import React from 'react';
import Image from 'next/image';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Droplet,
  Droplets,
  FileText,
  LayoutGrid,
  Lightbulb,
  Route,
  Search,
  Settings,
  Trash2,
  Trees,
  Users,
} from 'lucide-react';
import { getDynamicImageSrc } from '@/components/nagorik/design-system';
import { toBanglaNumber } from '@/data/constants';

interface StatsSectionProps {
  imageVersions: Record<string, string>;
  totalCasesCount: number;
  resolvedCount: number;
  activeCasesCount: number;
  resolutionRatePercent: number;
  onViewAllServices: () => void;
  onSelectCategory: (categoryLabelBn: string) => void;
}

const SERVICE_CATEGORIES = [
  {
    labelBn: 'বর্জ্য ব্যবস্থাপনা',
    icon: Trash2,
    bgClass: 'bg-[#EAF7EE] hover:bg-[#DCF2E3] border-[#D5EEDD]',
    iconColor: 'text-[#15803D]',
  },
  {
    labelBn: 'ড্রেনেজ ও জলাবদ্ধতা',
    icon: Droplets,
    bgClass: 'bg-[#EAF5FF] hover:bg-[#DBEAFE] border-[#D5E8FA]',
    iconColor: 'text-[#0284C7]',
  },
  {
    labelBn: 'সড়ক ও যানবাহন',
    icon: Route,
    bgClass: 'bg-[#FFF6EB] hover:bg-[#FFEDD5] border-[#FDE8CE]',
    iconColor: 'text-[#EA580C]',
  },
  {
    labelBn: 'আলোকসজ্জা',
    icon: Lightbulb,
    bgClass: 'bg-[#F3EEFF] hover:bg-[#EDE9FE] border-[#E6DEFA]',
    iconColor: 'text-[#6D28D9]',
  },
  {
    labelBn: 'পার্ক ও খেলার মাঠ',
    icon: Trees,
    bgClass: 'bg-[#EBF9F4] hover:bg-[#D5F3EB] border-[#D0EFE5]',
    iconColor: 'text-[#16A34A]',
  },
  {
    labelBn: 'নগর উন্নয়ন',
    icon: Building2,
    bgClass: 'bg-[#FFF0F0] hover:bg-[#FEE2E2] border-[#FADADA]',
    iconColor: 'text-[#DC2626]',
  },
  {
    labelBn: 'পানি ও স্যানিটেশন',
    icon: Droplet,
    bgClass: 'bg-[#ECF5FC] hover:bg-[#E0F2FE] border-[#D6EBF8]',
    iconColor: 'text-[#0284C7]',
  },
  {
    labelBn: 'অন্যান্য সেবা',
    icon: LayoutGrid,
    bgClass: 'bg-[#ECF3FA] hover:bg-[#E2EDF8] border-[#D8E6F3]',
    iconColor: 'text-[#0284C7]',
  },
];

const HOW_IT_WORKS_STEPS = [
  {
    titleBn: 'অভিযোগ দাখিল',
    subBn: 'সহজ ফর্মে জানান',
    icon: FileText,
  },
  {
    titleBn: 'বিভাগে প্রেরণ',
    subBn: 'সংশ্লিষ্ট বিভাগে পাঠানো হয়',
    icon: Search,
  },
  {
    titleBn: 'কার্যক্রম গ্রহণ',
    subBn: 'নির্ধারিত সময়ে ব্যবস্থা',
    icon: Settings,
  },
  {
    titleBn: 'সমাধান ও আপডেট',
    subBn: 'অগ্রগতি জানুন',
    icon: CheckCircle2,
  },
];

export default function StatsSection({
  imageVersions,
  totalCasesCount,
  resolvedCount,
  activeCasesCount,
  resolutionRatePercent,
  onViewAllServices,
  onSelectCategory,
}: StatsSectionProps) {
  return (
    <section
      aria-label="জনপ্রিয় সেবা, পরিসংখ্যান ও কাজের প্রক্রিয়া"
      className="relative rounded-2xl bg-white border border-civic-border-soft shadow-xs overflow-hidden"
    >
      <div className="p-5 sm:p-7 lg:p-8 space-y-7">
        {/* 1. জনপ্রিয় সেবা ও অভিযোগের বিভাগ (8 Category Cards) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-1.5 h-6 rounded-full bg-civic-primary inline-block"
              />
              <h2 className="text-lg sm:text-xl font-bold text-[#172033]">
                জনপ্রিয় সেবা ও অভিযোগের বিভাগ
              </h2>
            </div>

            <button
              type="button"
              onClick={onViewAllServices}
              className="text-xs sm:text-sm font-bold text-civic-primary hover:text-[#004D2A] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>সব সেবা দেখুন</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3.5">
            {SERVICE_CATEGORIES.map((cat) => {
              const IconComponent = cat.icon;
              return (
                <button
                  key={cat.labelBn}
                  type="button"
                  onClick={() => onSelectCategory(cat.labelBn)}
                  className={`group rounded-xl border py-4 px-3 flex flex-col items-center justify-center text-center gap-2.5 transition-all cursor-pointer ${cat.bgClass}`}
                >
                  <div className="w-10 h-10 rounded-lg bg-white/90 flex items-center justify-center shadow-2xs group-hover:scale-105 transition-transform">
                    <IconComponent className={`w-6 h-6 ${cat.iconColor}`} />
                  </div>
                  <span className="text-xs sm:text-[13px] font-bold text-[#172033] leading-snug">
                    {cat.labelBn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Two-Column Strip: [নাগরিক সেবা ও অভিযোগ] + [কীভাবে কাজ করে?] */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Left Box (6 Cols): Dark Green Gradient Banner — নাগরিক সেবা ও অভিযোগ */}
          <div className="lg:col-span-6 relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#00582A] via-civic-primary to-[#004D2A] text-white p-5 sm:p-6 shadow-sm flex flex-col justify-between">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-8 -bottom-8 w-44 h-44 rounded-full bg-[#10B981]/15 blur-2xl"
            />
            <div className="relative z-10 flex items-center justify-between gap-2">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-white">
                  নাগরিক সেবা ও অভিযোগ
                </h3>
                <div className="w-32 h-0.5 bg-[#34D399]/75 mt-1.5 rounded-full" />
              </div>
              <span className="text-[11px] font-medium text-white/85 bg-white/10 border border-white/15 px-2.5 py-0.5 rounded">
                ডেমো পরিসংখ্যান
              </span>
            </div>

            <div className="relative z-10 grid grid-cols-2 sm:grid-cols-4 gap-4 sm:divide-x sm:divide-white/15 pt-5">
              <div className="flex items-center gap-2.5 sm:pr-2">
                <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5 text-[#A7F3D0]" />
                </div>
                <div>
                  <div className="text-base sm:text-lg font-bold text-white tabular-nums leading-tight">
                    {toBanglaNumber(totalCasesCount)}
                  </div>
                  <div className="text-[11px] text-white/85 mt-0.5">
                    মোট অভিযোগ
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:pl-3 sm:pr-2">
                <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5 text-[#A7F3D0]" />
                </div>
                <div>
                  <div className="text-base sm:text-lg font-bold text-white tabular-nums leading-tight">
                    {toBanglaNumber(resolvedCount)}
                  </div>
                  <div className="text-[11px] text-white/85 mt-0.5">
                    সমাধান হয়েছে
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:pl-3 sm:pr-2">
                <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-[#A7F3D0]" />
                </div>
                <div>
                  <div className="text-base sm:text-lg font-bold text-white tabular-nums leading-tight">
                    {toBanglaNumber(activeCasesCount)}
                  </div>
                  <div className="text-[11px] text-white/85 mt-0.5">
                    প্রক্রিয়াধীন
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 sm:pl-3">
                <div className="w-9 h-9 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5 text-[#A7F3D0]" />
                </div>
                <div>
                  <div className="text-base sm:text-lg font-bold text-white tabular-nums leading-tight">
                    {toBanglaNumber(resolutionRatePercent)}%
                  </div>
                  <div className="text-[11px] text-white/85 mt-0.5">
                    সমাধানের হার
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Box (6 Cols): Soft Mint Card — কীভাবে কাজ করে? */}
          <div className="lg:col-span-6 rounded-2xl bg-gradient-to-r from-[#EFF9F4] via-[#F5FBF8] to-[#EBF7F2] border border-[#CDE6D8] p-5 sm:p-6 shadow-2xs flex flex-col justify-between">
            <h3 className="text-base sm:text-lg font-bold text-[#172033]">
              কীভাবে কাজ করে?
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {HOW_IT_WORKS_STEPS.map((stepItem, idx, arr) => {
                const StepIcon = stepItem.icon;
                return (
                  <div
                    key={stepItem.titleBn}
                    className="relative flex flex-col items-center text-center px-1"
                  >
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#B9DFC7] text-civic-primary flex items-center justify-center shadow-2xs mb-2">
                      <StepIcon className="w-5 h-5" />
                    </div>
                    <div className="text-xs sm:text-[13px] font-bold text-[#172033] leading-snug">
                      {stepItem.titleBn}
                    </div>
                    <div className="text-[11px] text-civic-muted mt-0.5 leading-tight">
                      {stepItem.subBn}
                    </div>

                    {/* Connector Arrow on Desktop */}
                    {idx < arr.length - 1 && (
                      <ArrowRight
                        aria-hidden="true"
                        className="hidden sm:block w-4 h-4 text-civic-primary/55 absolute -right-2 top-3"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Decorative Bangladesh Architectural Skyline & Soft Mint Wave */}
      <div className="relative h-20 sm:h-24 w-full overflow-hidden bg-gradient-to-b from-white via-[#EAF7F0] to-[#C8EAD8]/85 pointer-events-none select-none">
        <Image
          src={getDynamicImageSrc('bg2.png', imageVersions)}
          alt=""
          fill
          className="object-cover object-bottom opacity-85"
          referrerPolicy="no-referrer"
        />
      </div>
    </section>
  );
}
