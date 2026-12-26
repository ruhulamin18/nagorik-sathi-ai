'use client';

import React from 'react';
import { Bell, RotateCcw, User } from 'lucide-react';
import type { CaseRecord, NotificationRecord } from '@/components/nagorik/types';
import { PageHeader, StatusBadge } from '@/components/nagorik/design-system';

import type { DemoAuthSession } from '@/lib/auth';

interface MyCasesViewProps {
  cases: CaseRecord[];
  reopenedCases: CaseRecord[];
  notifications: NotificationRecord[];
  loading: boolean;
  authSession?: DemoAuthSession | null;
  onStartNewComplaint: () => void;
  onTrackCase: (caseNumber: string) => void;
}

export default function MyCasesView({
  cases,
  reopenedCases,
  notifications,
  loading,
  authSession,
  onStartNewComplaint,
  onTrackCase,
}: MyCasesViewProps) {
  const isRegisteredCitizen = authSession?.role === 'citizen';
  const displayName = isRegisteredCitizen
    ? authSession.nameBn
    : 'জনাব আব্দুর রহিম';
  const displaySubtitle = isRegisteredCitizen
    ? authSession.designationBn || 'নিবন্ধিত নাগরিক'
    : 'নিবন্ধিত নাগরিক • ওয়ার্ড নং ০২ (কাজীপাড়া)';
  const displayPhone = isRegisteredCitizen
    ? authSession.phone || 'প্রদান করা হয়নি'
    : '০১৭১১-০০০১০১';

  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={['নাগরিক পোর্টাল', 'আমার অভিযোগ ও প্রোফাইল']}
        titleBn="আমার অভিযোগসমূহ, প্রোফাইল, বিজ্ঞপ্তি ও আপিল ব্যবস্থাপনা"
        descriptionBn="আপনার দাখিলকৃত সকল অভিযোগের তালিকা, সিস্টেম বিজ্ঞপ্তি, নাগরিক প্রতিক্রিয়া এবং পুনরায় খোলার আবেদন।"
        actions={
          <button
            type="button"
            onClick={onStartNewComplaint}
            className="px-4 py-2 rounded-md bg-civic-primary hover:bg-civic-primary-dark text-white text-xs font-bold cursor-pointer"
          >
            নতুন অভিযোগ জমা দিন
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bg-white border border-civic-border-soft rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-3 border-b border-civic-border-soft pb-3">
            <div className="w-10 h-10 rounded-full bg-civic-primary text-white flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-civic-text truncate">
                {displayName}
              </h3>
              <p className="text-xs text-civic-muted truncate">
                {displaySubtitle}
              </p>
            </div>
          </div>
          <div className="text-xs space-y-1.5 text-civic-text">
            {isRegisteredCitizen && (
              <div className="truncate">
                <span className="text-civic-muted">ইমেইল:</span>{' '}
                <span className="font-mono">{authSession.email}</span>
              </div>
            )}
            <div>
              <span className="text-civic-muted">যোগাযোগ নম্বর:</span>{' '}
              <span className="font-mono">{displayPhone}</span>
            </div>
            <div>
              <span className="text-civic-muted">বিজ্ঞপ্তি মাধ্যম:</span> ওয়েব
              পোর্টাল ও এসএমএস
            </div>
            <div>
              <span className="text-civic-muted">দাখিলকৃত মোট অভিযোগ:</span>{' '}
              <span className="font-bold">{cases.length} টি</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 bg-white border border-civic-border-soft rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-bold text-civic-primary flex items-center gap-1.5">
            <Bell className="w-4 h-4 text-civic-primary" />
            <span>সাম্প্রতিক নাগরিক বিজ্ঞপ্তি ও আপিল আপডেট</span>
          </h3>
          <div className="divide-y divide-civic-border-soft text-xs">
            {notifications.slice(0, 4).map((n, i) => (
              <div
                key={n.id || i}
                className="py-2.5 flex items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-civic-text">
                    {n.titleBn || n.messageBn}
                  </span>
                  <div className="text-civic-muted">{n.messageBn}</div>
                </div>
                <span className="font-mono text-civic-muted shrink-0">
                  {n.channel || 'Web/SMS'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-civic-border-soft rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-civic-surface-muted border-b border-civic-border flex items-center justify-between">
          <span className="text-xs font-bold text-civic-text">
            আমার দাখিলকৃত অভিযোগ ও আপিল তালিকা ({cases.length} টি)
          </span>
          <span className="text-xs text-civic-danger font-bold">
            পুনরায় খোলা (Reopened): {reopenedCases.length} টি
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-civic-surface border-b border-civic-border text-xs font-bold text-civic-text">
                <th className="py-3 px-4">অভিযোগ নম্বর</th>
                <th className="py-3 px-4">অভিযোগের বিবরণ</th>
                <th className="py-3 px-4">দায়িত্বপ্রাপ্ত বিভাগ</th>
                <th className="py-3 px-4">কাজের অবস্থা</th>
                <th className="py-3 px-4 text-right">প্রতিক্রিয়া / আপিল</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-civic-border-soft text-xs">
              {loading && cases.length === 0 && (
                Array.from({ length: 4 }).map((_, idx) => (
                  <tr key={`my-skel-${idx}`} className="animate-pulse">
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-24 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-44 bg-slate-200 rounded mb-1.5" />
                      <div className="h-2.5 w-28 bg-slate-100 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-3.5 w-20 bg-slate-200 rounded" />
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="h-6 w-20 bg-slate-200 rounded-full" />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="h-7 w-32 bg-slate-200 rounded inline-block" />
                    </td>
                  </tr>
                ))
              )}
              {!loading && cases.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-10 px-4 text-center">
                    <p className="text-sm font-semibold text-civic-text">
                      আপনার এখনো কোনো অভিযোগ দাখিল করা হয়নি।
                    </p>
                    <p className="text-xs text-civic-muted mt-1">
                      যেকোনো নাগরিক সমস্যার সমাধান পেতে এখনই নতুন অভিযোগ জমা দিন।
                    </p>
                    <button
                      type="button"
                      onClick={onStartNewComplaint}
                      className="mt-4 px-4 py-2 rounded-md bg-civic-primary hover:bg-civic-primary-dark text-white text-xs font-bold transition cursor-pointer"
                    >
                      নতুন অভিযোগ জমা দিন
                    </button>
                  </td>
                </tr>
              )}
              {cases.map((c) => (
                <tr key={c.caseNumber} className="hover:bg-civic-surface">
                  <td className="py-3.5 px-4 font-mono font-bold text-civic-primary">
                    {c.caseNumber}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-civic-text">
                      {c.title}
                    </div>
                    <div className="text-civic-muted">{c.landmark}</div>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-civic-primary font-bold">
                    {c.primaryDepartmentId}
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => onTrackCase(c.caseNumber)}
                      className="px-3 py-1.5 rounded bg-civic-primary hover:bg-civic-primary-dark text-white text-xs font-bold inline-flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>ট্র্যাকিং, প্রতিক্রিয়া ও পুনরায় খোলা</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
