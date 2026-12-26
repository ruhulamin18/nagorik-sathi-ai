'use client';

import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  Briefcase,
  ClipboardCheck,
  Headset,
  Loader2,
  ShieldCheck,
  User,
  ChevronRight,
  X,
} from 'lucide-react';
import type { ActiveRole } from '@/types/platform';
import { DEMO_ACCOUNTS, type DemoAccountInfo } from '@/lib/auth';

export interface DemoRoleModalProps {
  open: boolean;
  onClose: () => void;
  onSelectRole: (account: DemoAccountInfo) => Promise<void> | void;
  loadingRole: DemoAccountInfo['role'] | null;
  errorMsg: string;
  targetRole: ActiveRole | null;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

type StaffDemoRole = Exclude<DemoAccountInfo['role'], 'citizen'>;

const ROLE_ICON_MAP: Record<StaffDemoRole, React.ReactNode> = {
  ward_desk: <Headset className="w-5 h-5" aria-hidden="true" />,
  officer: <Briefcase className="w-5 h-5" aria-hidden="true" />,
  supervisor: <ClipboardCheck className="w-5 h-5" aria-hidden="true" />,
  admin: <ShieldCheck className="w-5 h-5" aria-hidden="true" />,
};

const ROLE_DISPLAY_TITLE: Record<StaffDemoRole, string> = {
  ward_desk: 'হেল্পডেস্ক',
  officer: 'বিভাগীয় কর্মকর্তা',
  supervisor: 'তদারকি কর্মকর্তা',
  admin: 'সিস্টেম অ্যাডমিন',
};

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function DemoRoleModal({
  open,
  onClose,
  onSelectRole,
  loadingRole,
  errorMsg,
  targetRole,
  triggerRef,
}: DemoRoleModalProps) {
  const modalRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const isSubmitting = loadingRole !== null;

  useEffect(() => {
    if (!open) return;

    const triggerEl = triggerRef.current;
    // Focus close button safely when modal opens
    const rafId = window.requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!isSubmitting) {
          e.preventDefault();
          onClose();
        }
        return;
      }

      if (e.key === 'Tab' && modalRef.current) {
        const focusables = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (
            document.activeElement === first ||
            !modalRef.current.contains(document.activeElement)
          ) {
            e.preventDefault();
            last.focus();
          }
        } else if (
          document.activeElement === last ||
          !modalRef.current.contains(document.activeElement)
        ) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      window.cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      // Restore focus to the trigger button when closing
      triggerEl?.focus();
    };
  }, [open, onClose, isSubmitting, triggerRef]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/50 backdrop-blur-[2px]"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-role-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-civic-border bg-white shadow-2xl sm:max-w-[540px] max-h-[calc(100vh-1.5rem)] max-h-[calc(100dvh-1.5rem)]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-civic-border-soft bg-civic-surface px-4 py-3">
          <div className="min-w-0">
            <h2
              id="demo-role-modal-title"
              className="text-base font-semibold leading-tight text-civic-heading"
            >
              ডেমো অ্যাকাউন্ট নির্বাচন করুন
            </h2>
            <p className="text-xs text-civic-muted mt-0.5">
              যেকোনো একটি রোল নির্বাচন করে সরাসরি ডেমো সেশনে প্রবেশ করুন
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="ডেমো নির্বাচন উইন্ডো বন্ধ করুন"
            className="h-8 w-8 shrink-0 rounded-lg flex items-center justify-center text-civic-muted hover:text-civic-text hover:bg-civic-surface-muted disabled:opacity-50 transition focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {errorMsg && (
            <div
              role="alert"
              className="mb-3 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 flex items-start gap-2"
            >
              <AlertCircle
                className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          {DEMO_ACCOUNTS.find((account) => account.role === 'citizen') && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                const citizenAccount = DEMO_ACCOUNTS.find((account) => account.role === 'citizen');
                if (citizenAccount) void onSelectRole(citizenAccount);
              }}
              className={`group mb-3 flex w-full items-center justify-between gap-3 rounded-xl border border-civic-primary/25 bg-civic-primary-soft/40 px-3 py-2.5 text-left transition hover:bg-civic-primary-soft/70 focus:outline-none focus:ring-2 focus:ring-civic-primary disabled:cursor-not-allowed ${loadingRole === 'citizen' ? 'ring-2 ring-civic-primary' : ''}`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-civic-primary text-white">
                {loadingRole === 'citizen' ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <User className="h-5 w-5" aria-hidden="true" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold leading-tight text-civic-heading">নাগরিক পোর্টাল</span>
                <span className="mt-0.5 block text-xs leading-tight text-civic-muted">আমার অভিযোগ, প্রোফাইল ও বিজ্ঞপ্তি দেখুন</span>
                <span className="mt-1 inline-block max-w-full truncate rounded border border-civic-border-soft bg-white/70 px-1.5 py-0.5 font-mono text-[11px] text-civic-text">citizen@civic.gov.bd</span>
              </span>
              {loadingRole === 'citizen' ? <Loader2 className="h-4 w-4 animate-spin text-civic-primary" aria-hidden="true" /> : <ChevronRight className="h-4 w-4 shrink-0 text-civic-primary" aria-hidden="true" />}
            </button>
          )}

          <div className="my-2.5 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-civic-border-soft" />
            <span className="text-[11px] font-medium text-civic-muted">প্রাতিষ্ঠানিক কর্মক্ষেত্র</span>
            <span className="h-px flex-1 bg-civic-border-soft" />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DEMO_ACCOUNTS.map((account) => {
              if (account.role === 'citizen') return null;
              const isLoading = loadingRole === account.role;
              const isTarget = targetRole === account.role;
              const displayTitle = ROLE_DISPLAY_TITLE[account.role];

              return (
                <button
                  key={account.role}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onSelectRole(account)}
                  className={`group flex min-w-0 items-center gap-2.5 rounded-xl border p-2.5 text-left transition focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer disabled:cursor-not-allowed sm:p-3 ${
                    isTarget
                      ? 'border-civic-primary bg-civic-primary-soft/50 hover:bg-civic-primary-soft'
                      : 'border-civic-border-soft bg-white hover:border-civic-primary/50 hover:bg-civic-primary-soft/35'
                  } ${isSubmitting && !isLoading ? 'opacity-55' : ''}`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                      isTarget
                        ? 'bg-civic-primary text-white'
                        : 'bg-civic-primary-soft text-civic-primary group-hover:bg-civic-primary group-hover:text-white'
                    }`}
                  >
                    {isLoading ? (
                      <Loader2
                        className="w-4 h-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      ROLE_ICON_MAP[account.role]
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span className="truncate text-[13px] font-semibold leading-tight text-civic-heading" title={displayTitle}>
                        {displayTitle}
                      </span>
                      {isTarget && (
                        <span className="shrink-0 rounded-full bg-civic-primary px-1.5 py-0.5 text-[9px] font-semibold text-white">
                          নির্বাচিত
                        </span>
                      )}
                    </div>
                    <p className="truncate text-[11px] leading-snug text-civic-muted" title={account.designationBn}>
                      {account.designationBn}
                    </p>
                    <span className="mt-1.5 inline-block max-w-full truncate rounded border border-civic-border-soft bg-civic-surface px-1.5 py-0.5 font-mono text-[10.5px] text-civic-text" title={account.email}>
                      {account.email}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center gap-2 border-t border-civic-border-soft bg-civic-surface px-4 py-2.5 text-[11px] text-civic-muted">
          <ShieldCheck
            className="w-3.5 h-3.5 text-civic-primary shrink-0"
            aria-hidden="true"
          />
          <span>
            নিরাপত্তার স্বার্থে ডেমো সেশন সার্ভার-সাইড কুকির মাধ্যমে যাচাই হয়।
          </span>
        </div>
      </div>
    </div>
  );
}
