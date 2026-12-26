'use client';

import React from 'react';
import { Eye } from 'lucide-react';
import type { CaseRecord, CaseTaskRecord, DepartmentRecord } from '@/components/nagorik/types';
import { StatusBadge } from '@/components/nagorik/design-system';
import { OFFICER_DIRECTORY } from '@/data/constants';

interface RecentCasesTableProps {
  cases: CaseRecord[];
  departments: DepartmentRecord[];
  caseTasks: CaseTaskRecord[];
  loading: boolean;
  onTrackCase: (caseNumber: string) => void;
  onViewAll: () => void;
}

export default function RecentCasesTable({
  cases,
  departments,
  caseTasks,
  loading,
  onTrackCase,
  onViewAll,
}: RecentCasesTableProps) {
  return (
    <section className="bg-white border border-civic-border-soft rounded-xl overflow-hidden shadow-2xs">
      <div className="px-6 py-4 border-b border-civic-border-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-civic-text">
            সাম্প্রতিক অভিযোগ ও কাজের অবস্থা রেজিস্টার
          </h2>
          <p className="text-xs text-civic-muted">
            প্রতিটি অভিযোগ কোন দপ্তর ও কর্মকর্তার কাছে আছে এবং সমাধানের অগ্রগতি দেখুন
          </p>
        </div>
        <button
          type="button"
          onClick={onViewAll}
          className="text-xs font-bold text-civic-primary hover:underline"
        >
          সকল ফাইল ট্র্যাকিংয়ে দেখুন →
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-civic-surface border-b border-civic-border text-xs font-bold text-civic-text">
              <th className="py-3 px-4">অভিযোগ নম্বর</th>
              <th className="py-3 px-4">অভিযোগের বিবরণ ও স্থান</th>
              <th className="py-3 px-4">দায়িত্বপ্রাপ্ত বিভাগ ও কর্মকর্তা</th>
              <th className="py-3 px-4">উপ-কাজের অগ্রগতি</th>
              <th className="py-3 px-4">কাজের অবস্থা</th>
              <th className="py-3 px-4 text-right">পদক্ষেপ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-civic-border-soft text-xs">
            {loading && cases.length === 0 && (
              Array.from({ length: 5 }).map((_, idx) => (
                <tr key={`home-skel-${idx}`} className="animate-pulse">
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-24 bg-slate-200 rounded mb-1.5" />
                    <div className="h-2.5 w-16 bg-slate-100 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-48 bg-slate-200 rounded mb-1.5" />
                    <div className="h-2.5 w-32 bg-slate-100 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-28 bg-slate-200 rounded mb-1.5" />
                    <div className="h-2.5 w-24 bg-slate-100 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-3.5 w-20 bg-slate-200 rounded mb-1.5" />
                    <div className="h-2.5 w-20 bg-slate-100 rounded" />
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="h-6 w-20 bg-slate-200 rounded-full" />
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="h-7 w-16 bg-slate-200 rounded inline-block" />
                  </td>
                </tr>
              ))
            )}
            {cases.slice(0, 8).map((c) => {
              const dept = departments.find(
                (d) => d.deptId === c.primaryDepartmentId
              );
              const officer =
                OFFICER_DIRECTORY[c.primaryDepartmentId] ||
                OFFICER_DIRECTORY['DEPT-WASTE'];
              const caseSubtasks = caseTasks.filter(
                (st) => st.caseNumber === c.caseNumber
              );
              const completedSubtasks = caseSubtasks.filter((st) =>
                ['Completed', 'Resolution submitted', 'Verified'].includes(
                  st.status
                )
              ).length;

              return (
                <tr key={c.caseNumber} className="hover:bg-civic-surface">
                  <td className="py-3.5 px-4 font-mono font-bold text-civic-primary whitespace-nowrap">
                    {c.caseNumber}
                    <div className="text-[11px] font-normal text-civic-muted">
                      {c.wardId}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 max-w-xs">
                    <div className="font-bold text-civic-text truncate">
                      {c.title}
                    </div>
                    <div className="text-civic-muted truncate mt-0.5">
                      {c.landmark}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-civic-text">
                      {officer.nameBn}
                    </div>
                    <div className="text-civic-muted">
                      {dept?.nameBn || officer.deptBn}
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-civic-text">
                      {caseSubtasks.length > 0
                        ? `${completedSubtasks}/${caseSubtasks.length} ধাপ সম্পন্ন`
                        : 'প্রাথমিক যাচাই'}
                    </div>
                    <div className="text-civic-muted">
                      সময়সীমা: {c.slaHours || 24} ঘণ্টা
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={c.status} />
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onTrackCase(c.caseNumber)}
                      className="px-3 py-1.5 rounded border border-civic-border bg-white hover:bg-civic-primary hover:text-white text-xs font-bold text-civic-text transition inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>বিস্তারিত</span>
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
