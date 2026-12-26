'use client';

import React from 'react';
import { Settings } from 'lucide-react';
import type { AuditLogRecord, IntegrationLogRecord } from '@/components/nagorik/types';
import { PageHeader } from '@/components/nagorik/design-system';

interface AuditSettingsPanelProps {
  auditLogs: AuditLogRecord[];
  integrationLogs: IntegrationLogRecord[];
}

export default function AuditSettingsPanel({
  auditLogs,
  integrationLogs,
}: AuditSettingsPanelProps) {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[
          'প্রশাসনিক ব্যবস্থাপনা কর্মক্ষেত্র',
          'ইন্টিগ্রেশন, নিরীক্ষা লগ ও সেটিংস',
        ]}
        titleBn="নিরীক্ষা লগ (Audit Logs), ইন্টিগ্রেশন ও সিস্টেম সেটিংস"
        descriptionBn="সিস্টেমের প্রতিটি কার্যক্রমের অপরিবর্তনীয় নিরীক্ষা রেকর্ড এবং আন্তঃসিস্টেম ইন্টিগ্রেশন মনিটরিং।"
      />

      <div className="bg-white border border-civic-border-soft rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 bg-civic-surface-muted border-b border-civic-border flex items-center justify-between">
          <span className="font-bold text-xs text-civic-text">
            সিস্টেম নিরীক্ষা লগ ({auditLogs.length} টি)
          </span>
          <span className="text-xs text-civic-muted">
            ইন্টিগ্রেশন লগ: {integrationLogs.length} টি
          </span>
        </div>
        <div className="divide-y divide-civic-border-soft text-xs">
          {auditLogs.map((log, idx) => (
            <div
              key={log.id || idx}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-civic-surface"
            >
              <div>
                <div className="font-bold text-civic-text">
                  {log.detailsBn || log.action}
                </div>
                <div className="text-civic-muted mt-0.5">
                  অ্যাকশন: <span className="font-mono">{log.action}</span> •
                  সম্পাদনকারী:{' '}
                  <span className="font-medium">
                    {log.actorName || log.actorRole}
                  </span>
                </div>
              </div>
              <div className="font-mono text-civic-muted shrink-0">
                {log.createdAt
                  ? new Date(log.createdAt).toLocaleString('bn-BD')
                  : ''}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white border border-civic-border-soft rounded-lg p-5 space-y-3">
        <h3 className="text-sm font-bold text-civic-primary flex items-center gap-1.5">
          <Settings className="w-4 h-4" />
          <span>সিস্টেম কনফিগারেশন ও নিরাপত্তা নীতিমালা</span>
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-3.5 rounded border border-civic-border-soft bg-civic-surface">
            <div className="font-bold text-civic-text">
              এআই আস্থার থ্রেশহোল্ড (Confidence Threshold)
            </div>
            <div className="text-civic-muted mt-1">
              ৭৫% (0.75) এর নিচে হলে স্বয়ংক্রিয়ভাবে মানবিক পর্যালোচনায় (Human Review) প্রেরণ।
            </div>
          </div>
          <div className="p-3.5 rounded border border-civic-border-soft bg-civic-surface">
            <div className="font-bold text-civic-text">
              নাগরিক তথ্য গোপনীয়তা ও সম্মতি
            </div>
            <div className="text-civic-muted mt-1">
              অভিযোগ জমার পূর্বে নাগরিকের সম্মতি গ্রহণ এবং ব্যক্তিগত ফোন নম্বর মাস্কিং সক্রিয়।
            </div>
          </div>
          <div className="p-3.5 rounded border border-civic-border-soft bg-civic-surface">
            <div className="font-bold text-civic-text">
              ডেমো ডেটা ও নিরীক্ষা
            </div>
            <div className="text-civic-muted mt-1">
              সার্ভার চলাকালীন স্থানীয় ডেমো স্টোরে কার্যকলাপের অডিট ট্রেইল সংরক্ষিত।
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
