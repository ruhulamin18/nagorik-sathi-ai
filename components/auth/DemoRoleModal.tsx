'use client';

import React, { useEffect, useRef } from 'react';
import {
  AlertCircle,
  Briefcase,
  ClipboardCheck,
  Headset,
  Loader2,
  ShieldCheck,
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

const ROLE_ICON_MAP: Record<DemoAccountInfo['role'], React.ReactNode> = {
  ward_desk: <Headset className="w-5 h-5" aria-hidden="true" />,
  officer: <Briefcase className="w-5 h-5" aria-hidden="true" />,
  supervisor: <ClipboardCheck className="w-5 h-5" aria-hidden="true" />,
  admin: <ShieldCheck className="w-5 h-5" aria-hidden="true" />,
};

const ROLE_DISPLAY_TITLE: Record<DemoAccountInfo['role'], string> = {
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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-[2px]"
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
        className="w-full max-w-xl rounded-2xl border border-civic-border bg-white shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-civic-border-soft flex items-start justify-between gap-3 bg-civic-surface">
          <div>
            <h2
              id="demo-role-modal-title"
              className="text-base sm:text-lg font-bold text-civic-heading"
            >
              ডেমো অ্যাকাউন্ট নির্বাচন করুন
            </h2>
            <p className="text-xs text-civic-muted mt-0.5">
              যেকোনো একটি প্রাতিষ্ঠানিক রোল নির্বাচন করে সরাসরি কর্মক্ষেত্রে প্রবেশ করুন
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="ডেমো নির্বাচন উইন্ডো বন্ধ করুন"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-civic-muted hover:text-civic-text hover:bg-civic-surface-muted disabled:opacity-50 transition focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          {errorMsg && (
            <div
              role="alert"
              className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-700 flex items-start gap-2.5"
            >
              <AlertCircle
                className="w-4 h-4 text-red-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {DEMO_ACCOUNTS.map((account) => {
              const isLoading = loadingRole === account.role;
              const isTarget = targetRole === account.role;
              const displayTitle = ROLE_DISPLAY_TITLE[account.role];

              return (
                <button
                  key={account.role}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => void onSelectRole(account)}
                  className={`group text-left p-4 rounded-xl border transition focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer disabled:cursor-not-allowed ${
                    isTarget
                      ? 'border-civic-primary bg-civic-primary-soft/50 hover:bg-civic-primary-soft'
                      : 'border-civic-border-soft bg-white hover:border-civic-primary/50 hover:bg-civic-primary-soft/35'
                  } ${isSubmitting && !isLoading ? 'opacity-55' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition ${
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

                    {isTarget && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-civic-primary text-white whitespace-nowrap">
                        নির্বাচিত
                      </span>
                    )}
                  </div>

                  <div className="mt-3">
                    <div className="text-sm font-bold text-civic-heading leading-snug">
                      {displayTitle}
                    </div>
                    <p className="text-xs text-civic-muted mt-0.5 leading-snug">
                      {account.designationBn}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-civic-border-soft/80">
                    <span className="font-mono text-[11px] text-civic-text bg-civic-surface px-2 py-0.5 rounded border border-civic-border-soft inline-block break-all">
                      {account.email}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-civic-border-soft bg-civic-surface text-[11px] text-civic-muted flex items-center gap-2">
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
