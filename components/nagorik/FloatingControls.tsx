'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  AlertCircle,
  AlignJustify,
  Contrast,
  Eye,
  Link2,
  MousePointerClick,
  RefreshCw,
  RotateCcw,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { QUICK_QUESTION_CHIPS } from '@/lib/ai-support-kb';
import AiAvatar from '@/components/chat/AiAvatar';
import FormattedChatMessage from '@/components/chat/FormattedChatMessage';
import type {
  ChatApiErrorResponse,
  ChatApiRequest,
  ChatApiResponse,
  ChatMessage,
} from '@/types/chat';

const A11Y_STORAGE_KEY = 'nagorik_sathi_a11y_prefs_v2';
const MIN_FONT_PERCENT = 90;
const MAX_FONT_PERCENT = 130;
const STEP_FONT_PERCENT = 10;
const MAX_HISTORY_TURNS = 20;

interface A11yPrefs {
  fontPercent: number;
  monochrome: boolean;
  invert: boolean;
  bigCursor: boolean;
  highlightLinks: boolean;
  highlightHeadings: boolean;
  readingGuide: boolean;
}

const DEFAULT_A11Y_PREFS: A11yPrefs = {
  fontPercent: 100,
  monochrome: false,
  invert: false,
  bigCursor: false,
  highlightLinks: false,
  highlightHeadings: false,
  readingGuide: false,
};

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

function toBanglaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => BANGLA_DIGITS[Number(d)] ?? d);
}

function formatChatTime(date: Date = new Date()): string {
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;

  let period = 'রাত';
  if (hours >= 5 && hours < 12) period = 'সকাল';
  else if (hours >= 12 && hours < 15) period = 'দুপুর';
  else if (hours >= 15 && hours < 18) period = 'বিকাল';
  else if (hours >= 18 && hours < 20) period = 'সন্ধ্যা';

  return `${period} ${toBanglaDigits(hour12)}:${toBanglaDigits(minutes)}`;
}

function createWelcomeMessage(): ChatMessage {
  return {
    id: 'welcome-1',
    role: 'assistant',
    content:
      'স্বাগতম! আমি **নাগরিক সাথী AI**। **অভিযোগ দাখিল**, **কেস ট্র্যাকিং** (যেমন: NS-2026-1001), **সেবা তালিকা**, অফিস সময়সূচি বা জরুরি হটলাইন সম্পর্কে যেকোনো প্রশ্ন করতে পারেন।',
    timestamp: 'এখনই',
  };
}

function WheelchairIcon({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="4.5" r="1.75" fill="currentColor" stroke="none" />
      <path d="M10.5 8.5h4.5l1 5h3.5" />
      <path d="M10.5 8.5l-.8 4.5" />
      <path d="M16.5 13.5l2 5.5" />
      <path d="M15.2 15.5a5 5 0 1 1-6.9-4.6" />
    </svg>
  );
}

export default function FloatingControls() {
  const [a11yOpen, setA11yOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [prefs, setPrefs] = useState<A11yPrefs>(DEFAULT_A11Y_PREFS);
  const [guideY, setGuideY] = useState(240);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    createWelcomeMessage(),
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const msgCounterRef = useRef(1);
  const inFlightRef = useRef(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(A11Y_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<A11yPrefs>;
          setPrefs({
            fontPercent:
              typeof parsed.fontPercent === 'number' &&
              parsed.fontPercent >= MIN_FONT_PERCENT &&
              parsed.fontPercent <= MAX_FONT_PERCENT
                ? parsed.fontPercent
                : 100,
            monochrome: Boolean(parsed.monochrome),
            invert: Boolean(parsed.invert),
            bigCursor: Boolean(parsed.bigCursor),
            highlightLinks: Boolean(parsed.highlightLinks),
            highlightHeadings: Boolean(parsed.highlightHeadings),
            readingGuide: Boolean(parsed.readingGuide),
          });
        }
      } catch {
        // Ignore storage errors
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.fontSize = `${prefs.fontPercent}%`;
    root.classList.toggle('a11y-monochrome', prefs.monochrome);
    root.classList.toggle('a11y-invert', prefs.invert);
    root.classList.toggle('a11y-big-cursor', prefs.bigCursor);
    root.classList.toggle('a11y-highlight-links', prefs.highlightLinks);
    root.classList.toggle('a11y-highlight-headings', prefs.highlightHeadings);

    try {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    if (!prefs.readingGuide) return;
    const handleMouseMove = (e: MouseEvent) => {
      setGuideY(e.clientY);
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [prefs.readingGuide]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setA11yOpen(false);
        setChatOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (chatOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, chatOpen]);

  const requestGeminiReply = useCallback(
    async (
      historyForApi: { role: 'user' | 'assistant'; content: string }[],
      queryText: string
    ) => {
      const now = formatChatTime();

      const payload: ChatApiRequest = {
        messages: historyForApi.slice(-MAX_HISTORY_TURNS),
      };

      try {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = (await res.json().catch(() => null)) as
          | ChatApiResponse
          | ChatApiErrorResponse
          | null;

        if (!res.ok || !data || !('reply' in data) || !data.reply) {
          const errorText =
            data && 'error' in data && data.error
              ? data.error
              : 'এই মুহূর্তে উত্তর পাওয়া যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।';
          setMessages((prev) => [
            ...prev,
            {
              id: `error-${msgCounterRef.current++}`,
              role: 'assistant',
              content: errorText,
              timestamp: now,
              isError: true,
              failedQuery: queryText,
            },
          ]);
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: `assistant-${msgCounterRef.current++}`,
            role: 'assistant',
            content: data.reply,
            timestamp: now,
          },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: `error-${msgCounterRef.current++}`,
            role: 'assistant',
            content:
              'ইন্টারনেট বা সার্ভার সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
            timestamp: now,
            isError: true,
            failedQuery: queryText,
          },
        ]);
      } finally {
        inFlightRef.current = false;
        setIsLoading(false);
      }
    },
    []
  );

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || inFlightRef.current) return;

      inFlightRef.current = true;
      setIsLoading(true);

      const now = formatChatTime();

      const userMsg: ChatMessage = {
        id: `user-${msgCounterRef.current++}`,
        role: 'user',
        content: trimmed,
        timestamp: now,
      };

      const validHistory = messages
        .filter((m) => m.id !== 'welcome-1' && !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));
      const nextHistory = [...validHistory, { role: 'user' as const, content: trimmed }];

      setMessages((prev) => [...prev, userMsg]);
      setInputQuery('');
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }

      await requestGeminiReply(nextHistory, trimmed);
    },
    [messages, requestGeminiReply]
  );

  const handleRetry = useCallback(
    async (errorMsgId: string, failedQuery: string) => {
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      setIsLoading(true);

      const historyWithoutError = messages
        .filter((m) => m.id !== errorMsgId && m.id !== 'welcome-1' && !m.isError)
        .map((m) => ({ role: m.role, content: m.content }));

      setMessages((prev) => prev.filter((m) => m.id !== errorMsgId));
      await requestGeminiReply(historyWithoutError, failedQuery);
    },
    [messages, requestGeminiReply]
  );

  const handleClearChat = () => {
    if (inFlightRef.current) return;
    setMessages([createWelcomeMessage()]);
    setInputQuery('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(inputQuery);
  };

  const handleTextareaKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(inputQuery);
    }
  };

  const togglePref = (key: keyof Omit<A11yPrefs, 'fontPercent'>) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const a11yToggles: {
    key: keyof Omit<A11yPrefs, 'fontPercent'>;
    label: string;
    icon: React.ReactNode;
  }[] = [
    {
      key: 'monochrome',
      label: 'মনোক্রোম',
      icon: <Eye className="w-4 h-4 text-[#475569]" />,
    },
    {
      key: 'invert',
      label: 'ইনভার্ট',
      icon: <Contrast className="w-4 h-4 text-[#475569]" />,
    },
    {
      key: 'bigCursor',
      label: 'বড় কার্সর',
      icon: <MousePointerClick className="w-4 h-4 text-[#475569]" />,
    },
    {
      key: 'highlightLinks',
      label: 'লিঙ্ক হাইলাইট',
      icon: <Link2 className="w-4 h-4 text-[#475569]" />,
    },
    {
      key: 'highlightHeadings',
      label: 'শিরোনাম হাইলাইট',
      icon: (
        <span className="text-sm font-bold text-[#475569] leading-none">
          H
        </span>
      ),
    },
    {
      key: 'readingGuide',
      label: 'পড়ার গাইড',
      icon: <AlignJustify className="w-4 h-4 text-[#475569]" />,
    },
  ];

  const hasConversation = messages.length > 1;

  return (
    <>
      {/* Reading Guide Overlay */}
      {prefs.readingGuide && (
        <div
          aria-hidden="true"
          style={{ top: Math.max(0, guideY - 18) }}
          className="fixed left-0 right-0 h-9 bg-civic-accent/15 border-y-2 border-civic-accent/75 pointer-events-none z-40 transition-[top] duration-75"
        />
      )}

      {/* Middle-Right Docked Accessibility Tab + Drawer */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-[55] flex items-center pointer-events-none">
        {a11yOpen && (
          <div
            role="dialog"
            aria-label="এক্সেসিবিলিটি সেটিংস (Accessibility)"
            className="pointer-events-auto mr-2 w-[310px] sm:w-[330px] max-h-[calc(100vh-32px)] flex flex-col rounded-2xl border border-civic-border bg-white text-civic-text shadow-2xl overflow-hidden"
          >
            <div className="bg-civic-accent text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
                  <WheelchairIcon className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-bold leading-tight">
                    এক্সেসিবিলিটি
                  </h2>
                  <p className="text-[11px] text-white/90">
                    সহজ পাঠ ও দৃশ্যমানতা
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setA11yOpen(false)}
                aria-label="এক্সেসিবিলিটি মেনু বন্ধ করুন"
                className="w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 overflow-y-auto">
              <div className="pb-3 border-b border-civic-border-soft">
                <div className="flex items-center justify-between text-xs font-bold text-civic-text mb-2.5">
                  <span>ফন্টের আকার</span>
                  <span className="font-mono text-civic-accent font-bold">
                    {prefs.fontPercent}%
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs((prev) => ({
                        ...prev,
                        fontPercent: Math.min(
                          MAX_FONT_PERCENT,
                          prev.fontPercent + STEP_FONT_PERCENT
                        ),
                      }))
                    }
                    disabled={prefs.fontPercent >= MAX_FONT_PERCENT}
                    aria-label="ফন্ট বৃদ্ধি করুন"
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-civic-accent cursor-pointer ${
                      prefs.fontPercent > 100
                        ? 'bg-civic-accent text-white border-civic-accent'
                        : 'bg-[#7FB3A2] hover:bg-civic-accent text-white border-[#7FB3A2] hover:border-civic-accent'
                    } disabled:opacity-50`}
                  >
                    <span>A+ ফন্ট বৃদ্ধি</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPrefs((prev) => ({
                        ...prev,
                        fontPercent: Math.max(
                          MIN_FONT_PERCENT,
                          prev.fontPercent - STEP_FONT_PERCENT
                        ),
                      }))
                    }
                    disabled={prefs.fontPercent <= MIN_FONT_PERCENT}
                    aria-label="ফন্ট হ্রাস করুন"
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-civic-border bg-white hover:bg-civic-surface disabled:opacity-50 text-xs font-bold text-civic-text flex items-center justify-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-civic-accent cursor-pointer"
                  >
                    <span>A- ফন্ট হ্রাস</span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-civic-surface-muted">
                {a11yToggles.map((item) => {
                  const enabled = prefs[item.key];
                  return (
                    <div
                      key={item.key}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-civic-surface-muted flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <span className="text-sm font-medium text-civic-text">
                          {item.label}
                        </span>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={item.label}
                        onClick={() => togglePref(item.key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-civic-accent focus:ring-offset-1 ${
                          enabled ? 'bg-civic-accent' : 'bg-civic-border'
                        }`}
                      >
                        <span
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ${
                            enabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-civic-border-soft">
                <button
                  type="button"
                  onClick={() => setPrefs(DEFAULT_A11Y_PREFS)}
                  aria-label="এক্সেসিবিলিটি সেটিংস রিসেট করুন"
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-civic-border bg-white hover:bg-civic-surface text-xs font-bold text-[#475569] flex items-center justify-center gap-2 transition focus:outline-none focus:ring-2 focus:ring-civic-accent cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>রিসেট</span>
                </button>
              </div>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            setA11yOpen((prev) => !prev);
            setChatOpen(false);
          }}
          aria-label="এক্সেসিবিলিটি সেটিংস (Accessibility)"
          aria-expanded={a11yOpen}
          title="এক্সেসিবিলিটি (Accessibility)"
          className="pointer-events-auto w-12 h-14 rounded-l-2xl bg-civic-accent hover:bg-civic-accent-dark text-white border border-r-0 border-white/35 shadow-lg flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
        >
          <WheelchairIcon className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* Bottom-Right AI Support Circular-to-Pill Expandable Button & Gemini Chat Drawer */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[60] flex flex-col items-end gap-3 pointer-events-none">
        {chatOpen && (
          <div
            role="dialog"
            aria-label="নাগরিক সাথী AI চ্যাট"
            className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-[390px] h-[540px] max-h-[82vh] flex flex-col rounded-2xl border border-civic-border bg-white text-civic-text shadow-2xl overflow-hidden"
          >
            {/* Compact Sticky Header */}
            <div className="bg-gradient-to-r from-civic-primary to-civic-accent text-white px-4 py-2.5 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <AiAvatar size="header" />
                <div className="min-w-0">
                  <h2 className="text-[14px] font-bold leading-tight truncate">
                    নাগরিক সাথী AI
                  </h2>
                  <p className="text-[11px] text-white/90 flex items-center gap-1.5 leading-tight mt-0.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-emerald-300 shrink-0"
                      aria-hidden="true"
                    />
                    <span>সক্রিয়</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {hasConversation && (
                  <button
                    type="button"
                    onClick={handleClearChat}
                    disabled={isLoading}
                    aria-label="চ্যাট ইতিহাস মুছুন"
                    title="চ্যাট মুছুন"
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 text-white/90 hover:text-white disabled:opacity-50 transition focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setChatOpen(false)}
                  aria-label="AI চ্যাট বন্ধ করুন"
                  title="বন্ধ করুন"
                  className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 text-white transition focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Message Area with Slim Scrollbar */}
            <div className="flex-1 min-h-0 overflow-y-auto civic-scrollbar px-3.5 py-3 space-y-3 bg-civic-surface">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                if (isUser) {
                  return (
                    <div key={msg.id} className="flex flex-col items-end">
                      <div className="w-fit max-w-[82%] rounded-2xl rounded-br-sm bg-civic-primary text-white px-3.5 py-1.5 text-[13.5px] leading-snug whitespace-pre-wrap break-words shadow-2xs">
                        {msg.content}
                      </div>
                      <span className="text-[10px] text-civic-muted mt-1 px-1">
                        {msg.timestamp}
                      </span>
                    </div>
                  );
                }

                if (msg.isError) {
                  return (
                    <div key={msg.id} className="flex items-start gap-2">
                      <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0 mt-0.5">
                        <AlertCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      </div>
                      <div className="flex flex-col items-start min-w-0 max-w-[84%]">
                        <div
                          role="alert"
                          className="bg-red-50/80 border border-red-200/80 text-red-700 rounded-2xl rounded-bl-sm px-3.5 py-2.5 text-xs leading-relaxed break-words"
                        >
                          <p>{msg.content}</p>
                          {msg.failedQuery && (
                            <button
                              type="button"
                              disabled={isLoading}
                              onClick={() =>
                                void handleRetry(msg.id, msg.failedQuery!)
                              }
                              className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-red-200 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 transition cursor-pointer"
                            >
                              <RefreshCw className="w-3 h-3" />
                              <span>আবার চেষ্টা করুন</span>
                            </button>
                          )}
                        </div>
                        <span className="text-[10px] text-civic-muted mt-1 px-1">
                          {msg.timestamp}
                        </span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className="flex items-start gap-2">
                    <AiAvatar size="message" decorative />
                    <div className="flex flex-col items-start min-w-0 max-w-[84%]">
                      <div className="w-fit rounded-2xl rounded-bl-sm bg-white text-civic-text border border-civic-border-soft px-3.5 py-2.5 text-[13px] sm:text-[13.5px] leading-[1.55] break-words shadow-2xs">
                        <FormattedChatMessage content={msg.content} />
                      </div>
                      <span className="text-[10px] text-civic-muted mt-1 px-1">
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="flex items-start gap-2">
                  <AiAvatar size="message" decorative />
                  <div
                    role="status"
                    aria-label="AI উত্তর তৈরি করছে"
                    className="rounded-2xl rounded-bl-sm px-3.5 py-3 bg-white border border-civic-border-soft shadow-2xs flex items-center gap-1.5"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-civic-primary/70 animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-civic-primary/70 animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-1.5 h-1.5 rounded-full bg-civic-primary/70 animate-bounce" />
                  </div>
                </div>
              )}

              {/* Welcome State Quick Prompts */}
              {!hasConversation && (
                <div className="pt-1 pl-8 flex flex-wrap gap-1.5">
                  {QUICK_QUESTION_CHIPS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      disabled={isLoading}
                      onClick={() => void sendMessage(chip.query)}
                      className="text-xs px-2.5 py-1.5 rounded-full border border-civic-primary/25 bg-white hover:bg-civic-primary hover:text-white disabled:opacity-50 font-medium text-civic-primary transition focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Collapsed Single-Row Quick Prompts After First User Message */}
            {hasConversation && (
              <div className="px-3 py-1.5 bg-white border-t border-civic-border-soft flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                {QUICK_QUESTION_CHIPS.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => void sendMessage(chip.query)}
                    className="shrink-0 whitespace-nowrap text-[11px] px-2.5 py-1 rounded-full border border-civic-primary/20 bg-civic-primary-soft/60 hover:bg-civic-primary hover:text-white disabled:opacity-50 font-medium text-civic-primary transition focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={handleChatSubmit}
              className="px-3 pt-2.5 pb-2 bg-white border-t border-civic-border-soft shrink-0"
            >
              <div className="flex items-end gap-2">
                <div className="flex-1 rounded-2xl border border-civic-border bg-civic-surface focus-within:bg-white focus-within:ring-2 focus-within:ring-civic-primary/40 focus-within:border-civic-primary transition">
                  <textarea
                    ref={textareaRef}
                    rows={1}
                    value={inputQuery}
                    disabled={isLoading}
                    onChange={(e) => {
                      setInputQuery(e.target.value);
                      e.target.style.height = 'auto';
                      e.target.style.height = `${Math.min(e.target.scrollHeight, 96)}px`;
                    }}
                    onKeyDown={handleTextareaKeyDown}
                    placeholder="আপনার প্রশ্ন লিখুন..."
                    aria-label="আপনার প্রশ্ন লিখুন"
                    className="w-full min-h-[40px] max-h-[96px] resize-none overflow-y-auto civic-scrollbar bg-transparent px-3.5 py-2.5 text-[13.5px] leading-snug text-civic-text placeholder:text-civic-muted focus:outline-none disabled:opacity-60 block"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isLoading || !inputQuery.trim()}
                  aria-label="প্রশ্ন পাঠান"
                  className="h-10 w-10 shrink-0 rounded-xl bg-civic-primary hover:bg-civic-primary-dark disabled:bg-civic-surface-muted disabled:text-civic-muted text-white flex items-center justify-center transition focus:outline-none focus:ring-2 focus:ring-civic-primary cursor-pointer disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <p className="hidden sm:block text-[10px] text-civic-muted mt-1 px-1">
                Enter পাঠান • Shift+Enter নতুন লাইন
              </p>
            </form>
          </div>
        )}

        <div className="group pointer-events-auto relative flex items-center">
          <span className="pointer-events-none mr-2.5 px-3 py-1.5 rounded-full bg-civic-primary text-white text-xs font-bold shadow-md border border-white/30 whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200">
            AI Support
          </span>
          <button
            type="button"
            onClick={() => {
              setChatOpen((prev) => !prev);
              setA11yOpen(false);
            }}
            aria-label={
              chatOpen
                ? 'AI Support সহায়তা চ্যাট বন্ধ করুন'
                : 'AI Support সহায়তা চ্যাট খুলুন'
            }
            aria-expanded={chatOpen}
            title="AI Support (সহায়তা)"
            className="w-12 h-12 rounded-full bg-civic-primary hover:bg-civic-primary-dark text-white shadow-lg ring-2 ring-white/90 overflow-hidden flex items-center justify-center transition-transform duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-civic-primary cursor-pointer"
          >
            {chatOpen ? (
              <X className="w-5 h-5 shrink-0" />
            ) : (
              <AiAvatar size="launcher" decorative />
            )}
          </button>
        </div>
      </div>
    </>
  );
}
