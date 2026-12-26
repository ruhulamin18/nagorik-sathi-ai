'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  AlignJustify,
  Contrast,
  Eye,
  Headset,
  Link2,
  MousePointerClick,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import {
  QUICK_QUESTION_CHIPS,
  getAiSupportReply,
  type SupportMessage,
} from '@/lib/ai-support-kb';

const A11Y_STORAGE_KEY = 'nagorik_sathi_a11y_prefs_v2';
const MIN_FONT_PERCENT = 90;
const MAX_FONT_PERCENT = 130;
const STEP_FONT_PERCENT = 10;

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
  const [isTyping, setIsTyping] = useState(false);
  const [messages, setMessages] = useState<SupportMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      text: 'স্বাগতম! আমি নাগরিক সাথী AI Support। অভিযোগ দাখিল, কেস ট্র্যাকিং, প্রয়োজনীয় কাগজপত্র, অফিস সময়সূচি বা পোর্টাল লগইন সম্পর্কে যেকোনো প্রশ্ন করতে পারেন।',
      timestamp: 'এখনই',
    },
  ]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const msgCounterRef = useRef(1);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const streamIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
  }, [messages, isTyping, chatOpen]);

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    };
  }, []);

  const sendMessage = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);

    const now = new Date().toLocaleTimeString('bn-BD', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const userMsg: SupportMessage = {
      id: `user-${msgCounterRef.current++}`,
      sender: 'user',
      text: trimmed,
      timestamp: now,
    };

    const fullReply = getAiSupportReply(trimmed);
    const replyId = `assistant-${msgCounterRef.current++}`;

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsTyping(true);

    typingTimerRef.current = setTimeout(() => {
      setIsTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: replyId,
          sender: 'assistant',
          text: '',
          timestamp: now,
        },
      ]);

      let index = 0;
      const chunkSize = 3;
      streamIntervalRef.current = setInterval(() => {
        index = Math.min(fullReply.length, index + chunkSize);
        const partial = fullReply.slice(0, index);
        setMessages((prev) =>
          prev.map((m) => (m.id === replyId ? { ...m, text: partial } : m))
        );
        if (index >= fullReply.length && streamIntervalRef.current) {
          clearInterval(streamIntervalRef.current);
          streamIntervalRef.current = null;
        }
      }, 20);
    }, 450);
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(inputQuery);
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

  return (
    <>
      {/* Reading Guide Overlay */}
      {prefs.readingGuide && (
        <div
          aria-hidden="true"
          style={{ top: Math.max(0, guideY - 18) }}
          className="fixed left-0 right-0 h-9 bg-[#006a4e]/15 border-y-2 border-[#006a4e]/75 pointer-events-none z-40 transition-[top] duration-75"
        />
      )}

      {/* Middle-Right Docked Accessibility Tab + Drawer */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 z-[55] flex items-center pointer-events-none">
        {a11yOpen && (
          <div
            role="dialog"
            aria-label="এক্সেসিবিলিটি সেটিংস (Accessibility)"
            className="pointer-events-auto mr-2 w-[310px] sm:w-[330px] max-h-[calc(100vh-32px)] flex flex-col rounded-2xl border border-[#CBD5E1] bg-white text-[#1E293B] shadow-2xl overflow-hidden"
          >
            {/* Header matching reference image */}
            <div className="bg-[#006a4e] text-white px-4 py-3.5 flex items-center justify-between gap-3 shrink-0">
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

            {/* Body */}
            <div className="p-4 space-y-3 overflow-y-auto">
              {/* Font Size Section */}
              <div className="pb-3 border-b border-[#E2E8F0]">
                <div className="flex items-center justify-between text-xs font-bold text-[#1E293B] mb-2.5">
                  <span>ফন্টের আকার</span>
                  <span className="font-mono text-[#006a4e] font-bold">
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
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-[#006a4e] cursor-pointer ${
                      prefs.fontPercent > 100
                        ? 'bg-[#006a4e] text-white border-[#006a4e]'
                        : 'bg-[#7FB3A2] hover:bg-[#006a4e] text-white border-[#7FB3A2] hover:border-[#006a4e]'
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
                    className="min-h-[44px] px-3 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-50 text-xs font-bold text-[#1E293B] flex items-center justify-center gap-1.5 transition focus:outline-none focus:ring-2 focus:ring-[#006a4e] cursor-pointer"
                  >
                    <span>A- ফন্ট হ্রাস</span>
                  </button>
                </div>
              </div>

              {/* 6 Toggle Switch Rows */}
              <div className="divide-y divide-[#F1F5F9]">
                {a11yToggles.map((item) => {
                  const enabled = prefs[item.key];
                  return (
                    <div
                      key={item.key}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[#F1F5F9] flex items-center justify-center shrink-0">
                          {item.icon}
                        </div>
                        <span className="text-sm font-medium text-[#1E293B]">
                          {item.label}
                        </span>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-checked={enabled}
                        aria-label={item.label}
                        onClick={() => togglePref(item.key)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#006a4e] focus:ring-offset-1 ${
                          enabled ? 'bg-[#006a4e]' : 'bg-[#CBD5E1]'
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

              {/* Reset Button */}
              <div className="pt-2 border-t border-[#E2E8F0]">
                <button
                  type="button"
                  onClick={() => setPrefs(DEFAULT_A11Y_PREFS)}
                  aria-label="এক্সেসিবিলিটি সেটিংস রিসেট করুন"
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-xs font-bold text-[#475569] flex items-center justify-center gap-2 transition focus:outline-none focus:ring-2 focus:ring-[#006a4e] cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>রিসেট</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Right-Edge Docked Accessibility Tab Button */}
        <button
          type="button"
          onClick={() => {
            setA11yOpen((prev) => !prev);
            setChatOpen(false);
          }}
          aria-label="এক্সেসিবিলিটি সেটিংস (Accessibility)"
          aria-expanded={a11yOpen}
          title="এক্সেসিবিলিটি (Accessibility)"
          className="pointer-events-auto w-12 h-14 rounded-l-2xl bg-[#006a4e] hover:bg-[#00563f] text-white border border-r-0 border-white/35 shadow-lg flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
        >
          <WheelchairIcon className="w-6 h-6 text-white" />
        </button>
      </div>

      {/* Bottom-Right AI Support Circular-to-Pill Expandable Button & Chat Drawer */}
      <div className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-[60] flex flex-col items-end gap-3 pointer-events-none">
        {chatOpen && (
          <div
            role="dialog"
            aria-label="নাগরিক সাথী AI Support চ্যাট"
            className="pointer-events-auto w-[calc(100vw-2rem)] sm:w-96 max-h-[min(540px,calc(100vh-108px))] flex flex-col rounded-2xl border border-[#CBD5E1] bg-white text-[#1E293B] shadow-2xl overflow-hidden"
          >
            <div className="bg-[#005b32] text-white px-4 py-3 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#004425] border border-white/25 flex items-center justify-center shrink-0">
                  <Headset className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h2 className="text-sm font-bold leading-tight">
                    নাগরিক সাথী AI Support
                  </h2>
                  <p className="text-[11px] text-white/85">
                    তাৎক্ষণিক সেবা ও তথ্য সহায়ক (বাংলা / English)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setChatOpen(false)}
                aria-label="AI Support চ্যাট বন্ধ করুন"
                className="w-11 h-11 -mr-2 flex items-center justify-center rounded-lg hover:bg-[#004425] text-white focus:outline-none focus:ring-2 focus:ring-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3 bg-[#F8FAFC]">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed shadow-2xs ${
                      msg.sender === 'user'
                        ? 'bg-[#005b32] text-white rounded-br-xs'
                        : 'bg-white text-[#1E293B] border border-[#E2E8F0] rounded-bl-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[10px] text-[#64748B] mt-1 px-1">
                    {msg.timestamp}
                  </span>
                </div>
              ))}
              {isTyping && (
                <div className="flex flex-col items-start">
                  <div
                    aria-label="AI উত্তর লিখছে"
                    className="rounded-2xl rounded-bl-xs px-4 py-3 bg-white border border-[#E2E8F0] shadow-2xs flex items-center gap-1.5"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#005b32] animate-bounce [animation-delay:-0.3s]" />
                    <span className="w-2 h-2 rounded-full bg-[#005b32] animate-bounce [animation-delay:-0.15s]" />
                    <span className="w-2 h-2 rounded-full bg-[#005b32] animate-bounce" />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="px-3 py-2.5 bg-white border-t border-[#E2E8F0] flex flex-wrap gap-1.5 shrink-0">
              {QUICK_QUESTION_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => sendMessage(chip.query)}
                  className="min-h-[36px] px-2.5 py-1 rounded-full border border-[#005b32]/25 bg-[#F3FAF5] hover:bg-[#005b32] hover:text-white text-[11px] font-semibold text-[#005b32] transition focus:outline-none focus:ring-2 focus:ring-[#005b32] cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            <form
              onSubmit={handleChatSubmit}
              className="p-3 bg-white border-t border-[#E2E8F0] flex items-center gap-2 shrink-0"
            >
              <input
                type="text"
                value={inputQuery}
                onChange={(e) => setInputQuery(e.target.value)}
                placeholder="আপনার প্রশ্ন লিখুন (বাংলা বা English)..."
                aria-label="আপনার প্রশ্ন লিখুন"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] text-xs sm:text-sm text-[#1E293B] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#005b32] focus:bg-white"
              />
              <button
                type="submit"
                aria-label="প্রশ্ন পাঠান"
                className="min-w-[44px] min-h-[44px] px-3.5 rounded-lg bg-[#005b32] hover:bg-[#004425] text-white flex items-center justify-center transition focus:outline-none focus:ring-2 focus:ring-[#005b32] cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}

        {/* AI Support Button: Always circular icon, label reveals on hover/focus */}
        <div className="group pointer-events-auto relative flex items-center">
          <span className="pointer-events-none mr-2.5 px-3 py-1.5 rounded-full bg-[#005b32] text-white text-xs font-bold shadow-md border border-white/30 whitespace-nowrap opacity-0 translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 group-focus-within:opacity-100 group-focus-within:translate-x-0 transition-all duration-200">
            AI Support
          </span>
          <button
            type="button"
            onClick={() => {
              setChatOpen((prev) => !prev);
              setA11yOpen(false);
            }}
            aria-label="AI Support সহায়তা চ্যাট খুলুন"
            aria-expanded={chatOpen}
            title="AI Support (সহায়তা)"
            className="w-12 h-12 rounded-full bg-[#005b32] hover:bg-[#004425] text-white shadow-lg border-2 border-white flex items-center justify-center transition-transform duration-200 hover:scale-105 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#005b32] cursor-pointer"
          >
            <Headset className="w-5 h-5 shrink-0" />
          </button>
        </div>
      </div>
    </>
  );
}
