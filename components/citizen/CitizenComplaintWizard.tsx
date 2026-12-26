'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Check, Copy, LocateFixed, MapPin, Mic, Send, Sparkles, Upload } from 'lucide-react';
import type { PlatformSnapshot } from '@/components/nagorik/types';
import type { PipelineOutput } from '@/lib/ai-pipeline';
import WardInteractiveMap from '@/components/nagorik/WardInteractiveMap';
import { OFFICER_DIRECTORY, toBanglaNumber } from '@/data/constants';

const WIZARD_STEPS = ['বিবরণ ও প্রমাণ', 'অবস্থান নির্বাচন', 'AI বিশ্লেষণ', 'নিশ্চিত ও জমা'];

export default function CitizenComplaintWizard({
  snapshot,
  citizenName,
  citizenPhone,
  contactPreference,
  onComplete,
}: {
  snapshot: PlatformSnapshot;
  citizenName: string;
  citizenPhone: string;
  contactPreference: string;
  onComplete: (caseNumber: string) => void;
}) {
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [voiceMessage, setVoiceMessage] = useState('');
  const [imageName, setImageName] = useState('');
  const [imageData, setImageData] = useState('');
  const [wardId, setWardId] = useState(snapshot.wards[0]?.wardId || 'WARD-03');
  const [landmark, setLandmark] = useState('');
  const [latitude, setLatitude] = useState(23.7955);
  const [longitude, setLongitude] = useState(90.3735);
  const [analysis, setAnalysis] = useState<PipelineOutput | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');

  const dept = useMemo(() => analysis ? OFFICER_DIRECTORY[analysis.step6Responsibility.primaryDepartmentId] : null, [analysis]);
  const captureSpeech = () => {
    type RecognitionResult = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
    type RecognitionInstance = {
      lang: string;
      interimResults: boolean;
      onresult: ((event: RecognitionResult) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
    };
    type RecognitionConstructor = new () => RecognitionInstance;
    const speechWindow = window as Window & {
      SpeechRecognition?: RecognitionConstructor;
      webkitSpeechRecognition?: RecognitionConstructor;
    };
    const Recognition = speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceMessage('এই ব্রাউজারে বাংলা কণ্ঠ-থেকে-লেখা সুবিধা নেই। বিবরণটি লিখে দিন।');
      return;
    }
    const recognition = new Recognition();
    recognition.lang = 'bn-BD';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript || '';
      if (transcript) {
        setVoiceTranscript(transcript);
        setDescription((current) => current ? `${current} ${transcript}` : transcript);
        setVoiceMessage('কণ্ঠ থেকে লেখা তৈরি হয়েছে। জমা দেওয়ার আগে দেখে নিন।');
      }
    };
    recognition.onerror = () => setVoiceMessage('মাইক্রোফোন ব্যবহার করা যায়নি। অনুমতি পরীক্ষা করে আবার চেষ্টা করুন।');
    recognition.start();
    setVoiceMessage('শুনছি… কথা শেষ হলে লেখা বিবরণে যোগ হবে।');
  };

  const chooseImage = (file?: File) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('JPG, PNG বা WebP ছবি নির্বাচন করুন।');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('ছবির আকার সর্বোচ্চ ২ মেগাবাইট হতে পারবে।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageData(reader.result);
        setImageName(file.name);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const analyze = async () => {
    if (description.trim().length < 8) { setError('অন্তত ৮ অক্ষরে সমস্যার বিবরণ লিখুন।'); return; }
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/ai/pipeline', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: description, voiceTranscript, wardId, landmark, latitude, longitude, hasImage: Boolean(imageData), consentGiven: consent }),
      });
      const result = await response.json() as PipelineOutput & { error?: string };
      if (!response.ok) throw new Error(result.error || 'বিশ্লেষণ করা যায়নি।');
      if (!result.step1Validation.isValid) throw new Error(result.step1Validation.missingFields.join('، ') || 'আরও তথ্য প্রয়োজন।');
      setAnalysis(result);
      setStep(2);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'বিশ্লেষণ করা যায়নি।');
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!analysis || !consent) {
      setError('জমা দেওয়ার আগে সম্মতি দিন এবং বিশ্লেষণ সম্পন্ন করুন।');
      return;
    }
    if (analysis.step1Validation.isEmergency) {
      setError(analysis.step1Validation.emergencyWarningBn || 'জরুরি ঝুঁকির ক্ষেত্রে ৯৯৯-এ যোগাযোগ করুন।');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch('/api/platform', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'CREATE_CASE', payload: {
          title: title.trim() || description.trim().slice(0, 58), originalDescription: description,
          category: analysis.step3Classification.category, severity: analysis.step4Entities.severityClue,
          citizenUid: 'ignored-by-server', citizenName, citizenPhone,
          contactPreference, submittedVia: 'Citizen Portal', wardId, landmark,
          latitude, longitude, voiceTranscript, imageUrl: imageData || undefined,
        } }),
      });
      const result = await response.json() as { createdCase?: { caseNumber: string }; error?: string };
      if (!response.ok || !result.createdCase) throw new Error(result.error || 'অভিযোগ জমা দেওয়া যায়নি।');
      setReceipt(result.createdCase.caseNumber);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : 'অভিযোগ জমা দেওয়া যায়নি।');
    } finally {
      setBusy(false);
    }
  };

  if (receipt) return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-6 text-center shadow-sm sm:p-8" aria-live="polite">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-civic-primary"><Check className="h-7 w-7" /></span>
      <h2 className="mt-4 text-xl font-bold text-civic-heading">অভিযোগ জমা হয়েছে</h2>
      <p className="mt-2 text-sm text-civic-muted">আপনার ট্র্যাকিং নম্বরটি সংরক্ষণ করুন।</p>
      <div className="mx-auto mt-4 inline-flex items-center gap-2 rounded-lg border border-civic-border bg-civic-surface px-4 py-2 font-mono text-lg font-bold text-civic-primary">{receipt}<button type="button" onClick={() => void navigator.clipboard?.writeText(receipt)} aria-label="ট্র্যাকিং নম্বর কপি করুন"><Copy className="h-4 w-4" /></button></div>
      <button type="button" onClick={() => onComplete(receipt)} className="mt-5 block w-full rounded-lg bg-civic-primary px-4 py-3 font-bold text-white hover:bg-civic-primary-dark">আমার অভিযোগে দেখুন</button>
      <button type="button" onClick={() => window.print()} className="mt-2 rounded-lg border border-civic-border px-4 py-2 text-sm font-semibold">রসিদ প্রিন্ট করুন</button>
    </section>
  );

  return (
    <div className="space-y-5">
      <ol className="grid grid-cols-4 gap-1" aria-label="অভিযোগ জমা দেওয়ার ধাপ">
        {WIZARD_STEPS.map((label, index) => <li key={label} className="min-w-0"><div className={`mb-1 h-1 rounded-full ${index <= step ? 'bg-civic-primary' : 'bg-civic-border-soft'}`} /><span className={`block truncate text-[10px] font-semibold sm:text-xs ${index === step ? 'text-civic-primary' : 'text-civic-muted'}`}>{toBanglaNumber(index + 1)}. {label}</span></li>)}
      </ol>
      {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
      <section className="rounded-2xl border border-civic-border-soft bg-white p-5 shadow-sm sm:p-6">
        {step === 0 && <div className="space-y-4">
          <div><h2 className="text-lg font-bold">কী সমস্যা হয়েছে?</h2><p className="text-sm text-civic-muted">সমস্যা, সময়কাল ও কীভাবে প্রভাব পড়ছে তা লিখুন।</p></div>
          <label className="block text-sm font-semibold">সমস্যার বিবরণ<textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1200} rows={5} className="mt-1 block w-full rounded-lg border border-civic-border px-3 py-2 font-normal focus:outline-none focus:ring-2 focus:ring-civic-primary" placeholder="আপনার এলাকার সমস্যাটি লিখুন…" /></label>
          <div className="flex justify-end text-xs text-civic-muted">{toBanglaNumber(description.length)} / {toBanglaNumber(1200)}</div>
          <label className="block text-sm font-semibold">সংক্ষিপ্ত শিরোনাম (ঐচ্ছিক)<input value={title} onChange={(event) => setTitle(event.target.value)} className="mt-1 block w-full rounded-lg border border-civic-border px-3 py-2 font-normal" /></label>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-civic-primary/20 bg-civic-primary-soft/60 p-3 text-sm"><button type="button" onClick={captureSpeech} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-civic-primary/30 bg-white px-3 font-semibold text-civic-primary"><Mic className="h-4 w-4" />কণ্ঠ থেকে লেখা</button><span className="text-xs text-civic-muted">ব্রাউজারের speech recognition; অডিও ফাইল সংরক্ষণ হয় না।</span>{voiceMessage && <span role="status" className="w-full text-xs">{voiceMessage}</span>}</div>
          <div className="grid gap-3 sm:grid-cols-2"><label className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-civic-border bg-civic-surface p-3 text-center text-sm hover:border-civic-primary"><Upload className="mb-1 h-5 w-5 text-civic-primary" />ছবি যোগ করুন (JPG, PNG, WebP · সর্বোচ্চ ২ MB)<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => chooseImage(event.target.files?.[0])} /></label><div className="flex min-h-24 flex-col items-center justify-center rounded-xl border border-dashed border-civic-border bg-civic-surface p-3 text-center text-sm text-civic-muted"><span>ভিডিও আপলোড বর্তমানে নেই</span><span className="text-xs">AI বিশ্লেষণ লিখিত বিবরণ ব্যবহার করে; ছবি স্বয়ংক্রিয়ভাবে বিশ্লেষণ করে না।</span></div></div>
          {imageData && <div className="flex items-center gap-3"><Image src={imageData} alt="আপলোড করা অভিযোগের ছবি" width={64} height={64} unoptimized className="h-16 w-16 rounded-lg object-cover" /><span className="min-w-0 flex-1 truncate text-xs">{imageName}</span><button type="button" onClick={() => { setImageData(''); setImageName(''); }} className="text-xs font-semibold text-red-700">ছবি সরান</button></div>}
          <p className="text-xs text-civic-muted">ছবিটি ডেমো সার্ভারের ইন-মেমোরি রেকর্ডে রাখা হয়; স্থায়ী ফাইল সংরক্ষণ নয়। ব্যক্তিগত তথ্য আগে পরীক্ষা করুন—স্বয়ংক্রিয় মুখ বা নম্বরপ্লেট অস্পষ্টকরণ নেই।</p>
        </div>}
        {step === 1 && <div className="space-y-4"><div><h2 className="text-lg font-bold">সমস্যার অবস্থান</h2><p className="text-sm text-civic-muted">ওয়ার্ড ও কাছের পরিচিত স্থান নির্বাচন করুন।</p></div><div className="grid gap-3 sm:grid-cols-2"><label className="text-sm font-semibold">ওয়ার্ড<select value={wardId} onChange={(event) => setWardId(event.target.value)} className="mt-1 block w-full rounded-lg border border-civic-border bg-white px-3 py-2">{snapshot.wards.map((ward) => <option key={ward.wardId} value={ward.wardId}>{ward.nameBn}</option>)}</select></label><label className="text-sm font-semibold">রাস্তা বা পরিচিত স্থান<input value={landmark} onChange={(event) => setLandmark(event.target.value)} className="mt-1 block w-full rounded-lg border border-civic-border px-3 py-2" /></label></div><button type="button" onClick={() => navigator.geolocation.getCurrentPosition((position) => { setLatitude(position.coords.latitude); setLongitude(position.coords.longitude); }, () => setError('অবস্থান পাওয়া যায়নি। ওয়ার্ড ও ল্যান্ডমার্ক দিয়ে চালিয়ে যান।'))} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-civic-border px-3 text-sm font-semibold"><LocateFixed className="h-4 w-4" />আমার অবস্থান নিন</button><p className="text-xs text-civic-muted">GPS কেবল অনুমতি দিলে ব্রাউজার থেকে নেওয়া হবে। না দিলে মানচিত্রে পিন দিন বা ল্যান্ডমার্ক লিখুন।</p><WardInteractiveMap wards={snapshot.wards} assets={snapshot.assets} cases={snapshot.cases} selectedWardId={wardId} pickedLocation={{ lat: latitude, lng: longitude }} interactivePicker onSelectWard={setWardId} onPickCoordinates={(lat, lng, closestWard) => { setLatitude(lat); setLongitude(lng); setWardId(closestWard); }} /></div>}
        {step === 2 && <div className="space-y-4"><div><h2 className="text-lg font-bold">AI বিশ্লেষণ ও বিভাগ</h2><p className="text-sm text-civic-muted">বিশ্লেষণ লিখিত বিবরণ ও নির্বাচিত অবস্থানের ভিত্তিতে সম্ভাব্য বিভাগ সাজেস্ট করে।</p></div>{analysis ? <div className="rounded-xl border border-civic-border-soft bg-civic-surface p-4"><div className="text-xs text-civic-muted">সম্ভাব্য বিভাগ</div><div className="mt-1 text-lg font-bold text-civic-primary">{analysis.step6Responsibility.primaryDepartmentNameBn}</div><div className="mt-2 text-sm">সমস্যার ধরন: {analysis.step3Classification.categoryBn}</div><div className="mt-1 text-sm">সম্ভাব্য সময়সীমা: {toBanglaNumber(dept?.slaText || 'পর্যালোচনাধীন')}</div><p className="mt-2 text-xs text-civic-muted">{analysis.step6Responsibility.routingReasonBn}</p>{analysis.step1Validation.isEmergency && <p role="alert" className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-semibold text-amber-950">জরুরি ঝুঁকি শনাক্ত হয়েছে। অনুগ্রহ করে ৯৯৯-এ যোগাযোগ করুন; এই ফর্ম দিয়ে জরুরি সহায়তা পাঠানো হয় না।</p>}</div> : <button type="button" disabled={busy || description.trim().length < 8} onClick={() => void analyze()} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-civic-primary px-4 font-bold text-white disabled:opacity-50"><Sparkles className="h-4 w-4" />{busy ? 'বিশ্লেষণ চলছে…' : 'বিশ্লেষণ শুরু করুন'}</button>}</div>}
        {step === 3 && <div className="space-y-4"><div><h2 className="text-lg font-bold">জমা দেওয়ার আগে দেখে নিন</h2><p className="text-sm text-civic-muted">তথ্য ঠিক থাকলে অভিযোগ জমা দিন।</p></div><dl className="grid gap-3 rounded-xl bg-civic-surface p-4 text-sm"><div><dt className="text-xs text-civic-muted">বিবরণ</dt><dd>{description}</dd></div><div><dt className="text-xs text-civic-muted">অবস্থান</dt><dd>{snapshot.wards.find((ward) => ward.wardId === wardId)?.nameBn} · {landmark || 'ল্যান্ডমার্ক দেওয়া হয়নি'}</dd></div><div><dt className="text-xs text-civic-muted">প্রমাণ</dt><dd>{imageName || 'কোনো ছবি যোগ করা হয়নি'}</dd></div><div><dt className="text-xs text-civic-muted">প্রস্তাবিত বিভাগ</dt><dd>{analysis?.step6Responsibility.primaryDepartmentNameBn || 'বিশ্লেষণ বাকি'}</dd></div></dl><label className="flex items-start gap-2 rounded-lg border border-civic-border p-3 text-sm"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-1 accent-civic-primary" /><span>আমার দেওয়া তথ্য সংশ্লিষ্ট সিটি কর্পোরেশন বিভাগের সঙ্গে শেয়ার করতে সম্মতি দিচ্ছি।</span></label><button type="button" disabled={busy || !consent || !analysis || analysis.step1Validation.isEmergency} onClick={() => void submit()} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-civic-primary px-5 font-bold text-white disabled:opacity-50"><Send className="h-4 w-4" />{busy ? 'জমা হচ্ছে…' : 'অভিযোগ জমা দিন'}</button></div>}
        <div className="mt-5 flex items-center justify-between border-t border-civic-border-soft pt-4"><button type="button" disabled={step === 0 || busy} onClick={() => setStep((current) => Math.max(0, current - 1))} className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 text-sm font-semibold text-civic-primary disabled:opacity-40"><ArrowLeft className="h-4 w-4" />পেছনে</button>{step < 3 && <button type="button" disabled={busy || (step === 0 && description.trim().length < 8) || (step === 2 && !analysis)} onClick={() => { if (step === 2) setStep(3); else setStep((current) => current + 1); }} className="inline-flex min-h-10 items-center gap-1 rounded-lg bg-civic-primary px-4 text-sm font-bold text-white disabled:opacity-45">পরবর্তী ধাপ<ArrowRight className="h-4 w-4" /></button>}</div>
      </section>
    </div>
  );
}
