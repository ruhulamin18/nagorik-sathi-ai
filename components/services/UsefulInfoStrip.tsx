'use client';

import React from 'react';
import { FileDown, FileText, Headphones, MapPin, PhoneCall } from 'lucide-react';

interface UsefulInfoStripProps {
  infoToast: string | null;
  onScrollToFaq: () => void;
  onScrollToProcess: () => void;
  onHighlightDocs: () => void;
  onOpenWardInfo: () => void;
}

export default function UsefulInfoStrip({
  infoToast,
  onScrollToFaq,
  onScrollToProcess,
  onHighlightDocs,
  onOpenWardInfo,
}: UsefulInfoStripProps) {
  return (
    <section className="space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base sm:text-lg font-extrabold text-[#172033] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-civic-primary" />
          <span>উপকারী তথ্য ও নির্দেশনা</span>
        </h2>
        {infoToast && (
          <span className="text-xs font-bold text-civic-primary bg-[#EAF7EF] border border-[#CBEAD6] px-3 py-1 rounded-md">
            {infoToast}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <button
          type="button"
          onClick={onScrollToFaq}
          className="bg-[#F2FBF6] hover:bg-[#E6F7EE] border border-[#D4EEDF] rounded-xl p-4 flex items-center gap-3.5 text-left transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#DDF3E5] text-civic-primary flex items-center justify-center shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-[#172033]">
              সাধারণ জিজ্ঞাসা
            </div>
            <div className="text-[11px] text-civic-muted mt-0.5">(FAQ)</div>
          </div>
        </button>

        <button
          type="button"
          onClick={onScrollToProcess}
          className="bg-[#F2FBF6] hover:bg-[#E6F7EE] border border-[#D4EEDF] rounded-xl p-4 flex items-center gap-3.5 text-left transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#DDF3E5] text-civic-primary flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-[#172033]">
              আবেদন নির্দেশিকা
            </div>
            <div className="text-[11px] text-civic-muted mt-0.5">
              ধাপে ধাপে দেখুন
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onHighlightDocs}
          className="bg-[#F2FBF6] hover:bg-[#E6F7EE] border border-[#D4EEDF] rounded-xl p-4 flex items-center gap-3.5 text-left transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#DDF3E5] text-civic-primary flex items-center justify-center shrink-0">
            <FileDown className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-[#172033]">
              প্রয়োজনীয় কাগজ
            </div>
            <div className="text-[11px] text-civic-muted mt-0.5">
              ডাউনলোড করুন
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenWardInfo}
          className="bg-[#F2FBF6] hover:bg-[#E6F7EE] border border-[#D4EEDF] rounded-xl p-4 flex items-center gap-3.5 text-left transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#DDF3E5] text-civic-primary flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-[#172033]">
              ওয়ার্ডভিত্তিক তথ্য
            </div>
            <div className="text-[11px] text-civic-muted mt-0.5">
              আপনার এলাকা জানুন
            </div>
          </div>
        </button>

        <a
          href="tel:16106"
          className="bg-[#F2FBF6] hover:bg-[#E6F7EE] border border-[#D4EEDF] rounded-xl p-4 flex items-center gap-3.5 text-left transition cursor-pointer"
        >
          <div className="w-10 h-10 rounded-lg bg-[#DDF3E5] text-civic-primary flex items-center justify-center shrink-0">
            <PhoneCall className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs sm:text-sm font-extrabold text-[#172033]">
              সহায়তা প্রয়োজন?
            </div>
            <div className="text-[11px] text-civic-muted mt-0.5">
              কল করুন: ১৬১০৬
            </div>
          </div>
        </a>
      </div>
    </section>
  );
}
