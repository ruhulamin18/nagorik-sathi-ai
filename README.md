# নাগরিক সাথী এআই (Nagorik Sathi AI)

বাংলাদেশের সিটি কর্পোরেশনসমূহের (পাইলট: ঢাকা উত্তর সিটি কর্পোরেশন - DNCC) জন্য নির্মিত একটি **ডিজিটাল নাগরিক সেবা, বহু-বিভাগীয় অভিযোগ নিষ্পত্তি, এআই সহায়ক এবং তদারকি প্ল্যাটফর্ম**।

প্ল্যাটফর্মটি সম্পূর্ণ **স্ট্যান্ডঅ্যালোন ডেমো স্টেট** (`src/data/demoData.ts` ইন-মেমোরি রিপোজিটরি এবং ব্রাউজার `localStorage`) ব্যবহার করে চলে—কোনো এক্সটার্নাল ডাটাবেস বা এপিআই কী ছাড়াই লোকাল এনভায়রনমেন্টে চালানো যায়।

---

## মূল বৈশিষ্ট্যসমূহ (Key Features)

### ১. পাবলিক নাগরিক পোর্টাল (Citizen Portal — লগইন ছাড়াই উন্মুক্ত)
- **হোমপেজ ও ইন্টারেক্টিভ ওয়ার্ড ম্যাপ:** পাইলট ওয়ার্ড (`WARD-01`, `WARD-02`, `WARD-03`, `WARD-06`, `WARD-29`) অনুযায়ী অভিযোগের পরিসংখ্যান ও মানচিত্র।
- **নতুন অভিযোগ দাখিল (`/report`):** বর্জ্য, ড্রেনেজ, সড়কবাতি, রাস্তা সংস্কারসহ বিভিন্ন খাতে অভিযোগ দাখিল, ওয়ার্ড ও ল্যান্ডমার্ক নির্বাচন এবং লিঙ্কড কেস তৈরি।
- **অভিযোগ ট্র্যাকিং (`/track`, `/track/[caseId]`):** কেস নম্বর (যেমন `NS-2026-1001`) দিয়ে রিয়েল-টাইম অগ্রগতি, দায়িত্বপ্রাপ্ত কর্মকর্তা, সাব-টাস্ক অর্কেস্ট্রেশন এবং রিওপেন/আপত্তি প্রটোকল।
- **সেবা তালিকা (`/services`):** সিটি কর্পোরেশনের নাগরিক সেবাসমূহের ফি, সময়সীমা ও প্রয়োজনীয় কাগজপত্র অনুসন্ধান।

### ২. রোল-ভিত্তিক প্রাতিষ্ঠানিক পোর্টাল ও লগইন (`/login`)
নাগরিক পোর্টাল সবার জন্য উন্মুক্ত। তবে ৪টি প্রাতিষ্ঠানিক কর্মক্ষেত্রে প্রবেশের জন্য `/login` পেজ থেকে রোল-ভিত্তিক অথেনটিকেশন (`localStorage` সেশন) প্রয়োজন হয়:
- **হেল্পডেস্ক কর্মক্ষেত্র (`ward_desk`):** ওয়ার্ড সহায়তা কেন্দ্র থেকে নাগরিকদের পক্ষ থেকে অভিযোগ এন্ট্রি ও সহায়তা।
- **বিভাগীয় কর্মকর্তা কর্মক্ষেত্র (`officer`):** নির্ধারিত কেস ও সাব-টাস্ক গ্রহণ, প্রমাণ (Before/After) আপলোড ও সমাধান আপডেট।
- **তদারকি কর্মকর্তা কর্মক্ষেত্র (`supervisor`):** এসএলএ (SLA) মনিটরিং, ডুপ্লিকেট কেস যাচাই, রি-অ্যাসাইনমেন্ট ও অনুমোদন।
- **প্রশাসনিক ব্যবস্থাপনা কর্মক্ষেত্র (`admin`):** বিভাগ, ওয়ার্ড, রেসপন্সিবিলিটি রুলস, এসএলএ ও অডিট লগ ব্যবস্থাপনা।

`/login` পেজে ফর্মের পাশেই **Demo ID Information** বক্স রয়েছে—যেকোনো রোলে এক ক্লিকেই ইমেইল ও পাসওয়ার্ড অটো-ফিল করে লগইন করা যায়।

### ৩. ১০-ধাপ বাংলা AI অভিযোগ প্রক্রিয়াকরণ পাইপলাইন
1. Input validation ও জাতীয় জরুরি সেবা `৯৯৯` বিপদ সতর্কতা
2. বাংলা বানানভেদ, কথ্য শব্দ ও Code-switching প্রমিতকরণ
3. Issue classification (`Waste`, `Drainage`, `Streetlight`, `Road`, `Other`, `Uncertain`)
4. Entity extraction (Landmark, Ward, Asset, Duration, Severity)
5. Geospatial resolution (Ward ও Asset Registry মিলকরণ)
6. Rules-first Responsibility Recommendation (`RULE-WM-01`, `RULE-DRN-02`, `RULE-LGT-03`, `RULE-RD-04`, `RULE-MULTI-05`)
7. Duplicate Candidate Detection
8. অনুমোদিত নথিভিত্তিক RAG উত্তর ও উৎস নির্দেশনা
9. Confidence & Human-in-the-Loop (HITL) Escalation
10. Outcome Learning ও Research Evaluation

### ৪. এক্সেসিবিলিটি ও ফ্লোটিং AI Support সহায়তা
- **এক্সেসিবিলিটি ট্যাব ও মেনু (ডান পাশে মাঝামাঝি):**
  - **ফন্টের আকার:** `A+ ফন্ট বৃদ্ধি` ও `A- ফন্ট হ্রাস` (`90%` – `130%`)
  - **ভিজ্যুয়াল ও রিডিং টগল:** `মনোক্রোম`, `ইনভার্ট`, `বড় কার্সর`, `লিঙ্ক হাইলাইট`, `শিরোনাম হাইলাইট`, এবং `পড়ার গাইড`
  - **রিসেট:** সব সেটিংস ডিফল্টে ফিরিয়ে আনার সুবিধা (`localStorage`-এ সংরক্ষিত)
- **ফ্লোটিং AI Support চ্যাট (নিচে-ডানদিকে গোল বাটন):**
  - বাংলা ও ইংরেজি প্রশ্নের তাৎক্ষণিক উত্তর (লোকাল নলেজ বেজ ও কুইক-কোয়েশ্চেন চিপসসহ)।
  - টাইপিং ইন্ডিকেটর (`•••`) এবং অক্ষর-বাই-অক্ষর টাইপিং অ্যানিমেশন।
- **Back to Top বাটন:** স্ক্রল করলে নিচে-ডানদিকে গোল বাটন হিসেবে দেখা যায় এবং হোভার করলে `উপরে যান` লেবেল প্রদর্শিত হয়।

---

## ডেমো লগইন তথ্য (Demo Credentials)

| রোল (Role) | ইমেইল (Email) | পাসওয়ার্ড (Password) | প্রবেশ পথ (Route) |
| :--- | :--- | :--- | :--- |
| **Helpdesk** (`ward_desk`) | `helpdesk@civic.gov.bd` | `demo123` | `/?role=ward_desk` |
| **Officer** (`officer`) | `officer@civic.gov.bd` | `demo123` | `/officer/dashboard` |
| **Supervisor** (`supervisor`) | `supervisor@civic.gov.bd` | `demo123` | `/supervisor/dashboard` |
| **Admin** (`admin`) | `admin@civic.gov.bd` | `demo123` | `/admin/dashboard` |

---

## প্রযুক্তি (Tech Stack)

- **Framework:** Next.js 15 (App Router)
- **UI & Language:** React 19, TypeScript 5
- **Styling:** Tailwind CSS v4, `Noto Sans Bengali` (Local Font)
- **Icons & Motion:** `lucide-react`, `motion`
- **Validation:** `zod`, `@hookform/resolvers`

---

## প্রজেক্ট স্ট্রাকচার (Project Structure)

```text
nagorik-sathi-ai/
├── app/
│   ├── api/
│   │   ├── ai/pipeline/        # ১০-ধাপ AI পাইপলাইন API
│   │   ├── ai/rag/             # নথিভিত্তিক RAG অনুসন্ধান API
│   │   ├── images/             # ডায়নামিক ইমেজ ম্যানিফেস্ট ও সার্ভিং
│   │   └── platform/           # প্ল্যাটফর্ম স্ন্যাপশট ও অ্যাকশন API
│   ├── admin/[...slug]/        # অ্যাডমিন পোর্টাল রুট
│   ├── officer/[...slug]/      # বিভাগীয় কর্মকর্তা রুট
│   ├── supervisor/[...slug]/   # তদারকি কর্মকর্তা রুট
│   ├── citizen/[...slug]/      # নাগরিক পোর্টাল রুট
│   ├── login/                  # ডেডিকেটেড লগইন পেজ
│   ├── report/                 # নতুন অভিযোগ দাখিল পেজ
│   ├── services/               # সেবা তালিকা পেজ
│   ├── track/                  # অভিযোগ ট্র্যাকিং পেজ
│   ├── globals.css             # Tailwind ও Accessibility CSS
│   ├── layout.tsx              # রুট লেআউট ও FloatingControls
│   └── page.tsx                # মূল নাগরিক পোর্টাল হোমপেজ
├── components/nagorik/
│   ├── NagorikSathiApp.tsx     # মূল অ্যাপ ও রোল-ভিত্তিক রাউটিং
│   ├── FloatingControls.tsx    # Accessibility মেনু ও AI Support চ্যাট
│   ├── HelpdeskWorkspaceView.tsx
│   ├── OfficerAndSupervisorView.tsx
│   ├── AdminAndResearchView.tsx
│   ├── IntakeAndAssistantView.tsx
│   ├── CaseTrackingAndOrchestrationView.tsx
│   ├── ServiceDiscoveryAndRagView.tsx
│   ├── WardInteractiveMap.tsx
│   ├── design-system.tsx       # শেয়ার্ড UI ও InstitutionalAppShell
│   └── types.ts
├── lib/
│   ├── auth.ts                 # ডেমো অথেনটিকেশন ও localStorage সেশন
│   ├── ai-support-kb.ts        # AI Support লোকাল নলেজ বেজ
│   └── utils.ts
└── src/
    ├── data/demoData.ts        # পাইলট ওয়ার্ড, কেস, সেবা ও রুলস ডেটা
    ├── db/repository.ts        # ইন-মেমোরি ডেটা রিপোজিটরি
    └── lib/ai-pipeline.ts      # বাংলা AI অভিযোগ প্রক্রিয়াকরণ পাইপলাইন
```

---

## লোকাল সেটআপ ও কমান্ড (Getting Started)

```bash
# ১. ডিপেন্ডেন্সি ইনস্টল করুন
npm install

# ২. ডেভেলপমেন্ট সার্ভার চালু করুন
npm run dev
```

ব্রাউজারে `http://localhost:3000` ভিজিট করুন।

### অন্যান্য প্রয়োজনীয় স্ক্রিপ্ট
- `npm run lint` — ESLint কোড কোয়ালিটি চেক
- `npx tsc --noEmit` — TypeScript টাইপ চেক
- `npm run build` — প্রোডাকশন বিল্ড তৈরি
- `npm run clean` — `.next` বিল্ড ক্যাশ পরিষ্কার করা
