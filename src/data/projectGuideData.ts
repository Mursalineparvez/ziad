export interface BilingualText {
  en: string;
  bn: string;
}

export interface VivaQuestionItem {
  id: number;
  category: BilingualText;
  question: BilingualText;
  answer: BilingualText;
}

export interface RoadmapPhase {
  phase: string;
  status: 'Completed' | 'Planned';
  title: BilingualText;
  timeline: string;
  items: BilingualText[];
}

export interface ModuleSummary {
  name: BilingualText;
  route: string;
  summary: BilingualText;
}

export const PROJECT_META = {
  appName: 'Kestrel CRM',
  ownerName: 'Md. Ziad Hossain',
  ownerRole: 'Founder & Workspace Owner',
  subtitle: {
    en: 'Complete Project Documentation, System Architecture, Roadmap & Viva Voce Q&A Guide',
    bn: 'সম্পূর্ণ প্রজেক্ট ডকুমেন্টেশন, সিস্টেম আর্কিটেকচার, রোডম্যাপ এবং ভাইভা প্রশ্নোত্তর গাইড',
  },
  overview: {
    en: 'Kestrel CRM is a modern, multi-tenant, enterprise-ready Customer Relationship Management (CRM) web application built with React 19, TypeScript, Vite, Tailwind CSS, Express.js, Cloud Firestore, Firebase Authentication, and Google Gemini AI. It enables revenue teams to manage contacts, companies, custom object lists, drag-and-drop deal pipelines, tasks, calendar meetings, real-time collaboration timelines, automated workflows, outbound SSRF-protected webhooks, and executive analytics under strict Role-Based Access Control (RBAC).',
    bn: 'Kestrel CRM হলো একটি আধুনিক, মাল্টি-টেন্যান্ট, এন্টারপ্রাইজ-মানের কাস্টমার রিলেশনশিপ ম্যানেজমেন্ট (CRM) ওয়েব অ্যাপ্লিকেশন, যা React 19, TypeScript, Vite, Tailwind CSS, Express.js, Cloud Firestore, Firebase Authentication এবং Google Gemini AI ব্যবহার করে তৈরি। এটি একটি বিজনেস বা রেভিনিউ টিমকে কন্টাক্ট, কোম্পানি, কাস্টম অবজেক্ট লিস্ট, ড্র্যাগ-অ্যান্ড-ড্রপ ডিল পাইপলাইন, টাস্ক, ক্যালেন্ডার মিটিং, রিয়েল-টাইম অ্যাক্টিভিটি টাইমলাইন, অটোমেটেড ওয়ার্কফ্লো, SSRF-সুরক্ষিত ওয়েববুক এবং রোল-বেজড অ্যাক্সেস কন্ট্রোল (RBAC)-এর মাধ্যমে ডেটা ও টিম পরিচালনা করতে সাহায্য করে।',
  },
};

export const TECH_STACK: { layer: BilingualText; stack: string; purpose: BilingualText }[] = [
  {
    layer: { en: 'Frontend UI & Routing', bn: 'ফ্রন্টএন্ড ইউআই ও রাউটিং' },
    stack: 'React 19, TypeScript, Vite 8, React Router v7, Tailwind CSS v4, Lucide Icons',
    purpose: {
      en: 'Responsive, modular single-page interface with dark/light theming and protected routes.',
      bn: 'লাইট/ডার্ক থিম এবং প্রোটেক্টেড রাউটসহ দ্রুত ও রেসপন্সিভ সিঙ্গেল-পেজ অ্যাপ্লিকেশন।',
    },
  },
  {
    layer: { en: 'Data Visualization & DnD', bn: 'চার্ট ও ড্র্যাগ-অ্যান্ড-ড্রপ' },
    stack: 'Recharts 3, @dnd-kit/core, @dnd-kit/sortable, Motion, Sonner',
    purpose: {
      en: 'Interactive revenue/pipeline charts, Kanban stage drag-and-drop, and toast feedback.',
      bn: 'ইন্টারঅ্যাক্টিভ চার্ট, ডিল কানবান বোর্ডের ড্র্যাগ-অ্যান্ড-ড্রপ এবং নোটিফিকেশন টোস্ট।',
    },
  },
  {
    layer: { en: 'Database & Auth', bn: 'ডেটাবেস ও অথেনটিকেশন' },
    stack: 'Firebase Authentication (Google + Email/Password) & Cloud Firestore + Security Rules',
    purpose: {
      en: 'Real-time multi-tenant workspace persistence with server-verified email and RBAC rules.',
      bn: 'রিয়েল-টাইম ডেটা সিঙ্ক, ইমেইল ভেরিফিকেশন এবং কঠোর ফায়ারস্টোর সিকিউরিটি রুলস।',
    },
  },
  {
    layer: { en: 'Backend API & AI', bn: 'ব্যাকএন্ড এপিআই ও এআই' },
    stack: 'Node.js, Express 4, @google/genai (gemini-4-hydrogen), jose (JWKS), Zod',
    purpose: {
      en: 'Firebase ID token verification, rate-limited Gemini AI endpoints, and SSRF-safe webhook dispatch.',
      bn: 'সার্ভার-সাইড Firebase টোকেন যাচাই, রেট-লিমিটেড Gemini AI প্রিন্ট/ড্রাফট ও নিরাপদ ওয়েববুক ডিসপ্যাচ।',
    },
  },
];

export const RBAC_ROLES: { role: string; label: BilingualText; permissions: BilingualText }[] = [
  {
    role: 'Owner',
    label: { en: 'Workspace Owner (e.g., Md. Ziad Hossain)', bn: 'ওয়ার্কস্পেস ওনার (যেমন: Md. Ziad Hossain)' },
    permissions: {
      en: 'Full control including workspace deletion, ownership governance, RBAC, audit logs, integrations, and all CRM records.',
      bn: 'সর্বোচ্চ ক্ষমতা: ওয়ার্কস্পেস ডিলিট, মেম্বার/রোল ম্যানেজমেন্ট, অডিট লগ, ইন্টিগ্রেশন এবং সব CRM ডেটা নিয়ন্ত্রণ।',
    },
  },
  {
    role: 'Admin',
    label: { en: 'Administrator', bn: 'অ্যাডমিনিস্ট্রেটর' },
    permissions: {
      en: 'Manage workspace settings, invite/remove members, assign roles (except Owner), view audit logs, and configure webhooks.',
      bn: 'ওয়ার্কস্পেস সেটিংস, মেম্বার ইনভাইট/রিমুভ, রোল পরিবর্তন, অডিট লগ দেখা এবং ওয়েববুক কনফিগার করা।',
    },
  },
  {
    role: 'Manager',
    label: { en: 'Sales Manager', bn: 'সেলস ম্যানেজার' },
    permissions: {
      en: 'Customize pipeline stages, manage custom attributes, delete CRM records/automations, and oversee team analytics.',
      bn: 'পাইপলাইন স্টেজ কাস্টমাইজ, কাস্টম ফিল্ড তৈরি/মুছা, রেকর্ড ডিলিট এবং টিম রিপোর্ট পরিচালনা।',
    },
  },
  {
    role: 'Member',
    label: { en: 'Standard Member', bn: 'সদস্য (মেম্বার)' },
    permissions: {
      en: 'Create and edit contacts, companies, deals, lists, tasks, notes, comments, and run automations.',
      bn: 'কন্টাক্ট, কোম্পানি, ডিল, লিস্ট, টাস্ক, নোট ও কমেন্ট তৈরি ও আপডেট করতে পারে।',
    },
  },
  {
    role: 'Viewer',
    label: { en: 'Read-Only Viewer', bn: 'ভিউয়ার (শুধুমাত্র দেখার অনুমতি)' },
    permissions: {
      en: 'Read-only access to dashboards, records, pipelines, and reports. Cannot create, edit, or delete data.',
      bn: 'শুধুমাত্র ড্যাশবোর্ড, রেকর্ড, পাইপলাইন ও রিপোর্ট দেখতে পারে; কোনো ডেটা পরিবর্তন বা ডিলিট করতে পারে না।',
    },
  },
];

export const CORE_MODULES: ModuleSummary[] = [
  {
    name: { en: 'Executive Dashboard', bn: 'ড্যাশবোর্ড' },
    route: '/dashboard',
    summary: {
      en: 'Live KPI cards, won vs. open pipeline charts, stage funnel, customizable widgets, date filters, and CSV export.',
      bn: 'রিয়েল-টাইম কেপিআই কার্ড, মাসভিত্তিক রেভিনিউ চার্ট, স্টেজ ফানেল, কাস্টমাইজেবল উইজেট ও CSV এক্সপোর্ট।',
    },
  },
  {
    name: { en: 'Contacts & 360° Profile', bn: 'কন্টাক্ট ও ৩৬০° প্রোফাইল' },
    route: '/contacts',
    summary: {
      en: 'Full directory, bulk actions, CSV import/export, duplicate merge, saved views, activity timeline, notes, and AI email drafts.',
      bn: 'সার্চ, ফিল্টার, বাল্ক অ্যাকশন, CSV ইমপোর্ট/এক্সপোর্ট, ডুপ্লিকেট মার্জ, টাইমলাইন এবং AI ইমেইল ড্রাফট।',
    },
  },
  {
    name: { en: 'Companies Database', bn: 'কোম্পানি ডেটাবেস' },
    route: '/companies',
    summary: {
      en: 'Organization profiles, annual revenue, industry filters, linked contacts/deals, and AI account briefs.',
      bn: 'প্রতিষ্ঠানের বিস্তারিত তথ্য, বার্ষিক আয়, ইন্ডাস্ট্রি ফিল্টার, লিঙ্কড কন্টাক্ট/ডিল এবং AI অ্যাকাউন্ট ব্রিফ।',
    },
  },
  {
    name: { en: 'Custom Lists & Spreadsheet Grid', bn: 'কাস্টম লিস্ট ও স্প্রেডশিট গ্রিড' },
    route: '/lists/:id',
    summary: {
      en: 'Attio-style flexible lists with dynamic typed columns, inline editing, grouping, sorting, and saved views.',
      bn: 'Attio-স্টাইল ডাইনামিক কলামসহ কাস্টম লিস্ট, ইনলাইন এডিট, গ্রুপিং, সর্টিং এবং সেভড ভিউ।',
    },
  },
  {
    name: { en: 'Deals & Kanban Pipeline', bn: 'ডিল ও কানবান পাইপলাইন' },
    route: '/deals',
    summary: {
      en: 'Drag-and-drop stage board powered by dnd-kit, probability-weighted forecasting, loss reasons, and stage editor.',
      bn: 'dnd-kit দিয়ে তৈরি ড্র্যাগ-অ্যান্ড-ড্রপ কানবান বোর্ড, ওয়েটেড ফোরকাস্ট এবং পাইপলাইন স্টেজ এডিটর।',
    },
  },
  {
    name: { en: 'Tasks, Calendar & Activities', bn: 'টাস্ক, ক্যালেন্ডার ও অ্যাক্টিভিটি' },
    route: '/tasks | /calendar | /activities',
    summary: {
      en: 'Priority task board, chronological meeting scheduler with conflict validation, and workspace-wide interaction log.',
      bn: 'টাস্ক ম্যানেজমেন্ট, মিটিং শিডিউলার এবং কাস্টমারদের সাথে সব কল/ইমেইল/নোটের টাইমলাইন।',
    },
  },
  {
    name: { en: 'Reports & AI Pipeline Insights', bn: 'রিপোর্ট ও এআই অ্যানালিটিক্স' },
    route: '/reports',
    summary: {
      en: '7 report metrics across Bar/Line/Area/Pie charts, custom saved reports, print/PDF export, and Gemini pipeline diagnostics.',
      bn: '৭ ধরনের রিপোর্ট মেট্রিক, ৪ ধরনের চার্ট, সেভড রিপোর্ট এবং Gemini AI ভিত্তিক পাইপলাইন বিশ্লেষণ।',
    },
  },
  {
    name: { en: 'Workflow Automations Engine', bn: 'অটোমেশন ইঞ্জিন' },
    route: '/automations',
    summary: {
      en: 'Trigger -> Condition -> Action rules (create tasks, log activities, add tags, assign owners, send notifications) with run logs.',
      bn: 'ট্রিগার -> কন্ডিশন -> অ্যাকশন ভিত্তিক স্বয়ংক্রিয় ওয়ার্কফ্লো এবং প্রতিটি রানের এক্সিকিউশন হিস্ট্রি।',
    },
  },
  {
    name: { en: 'Integrations & Settings', bn: 'ইন্টিগ্রেশন ও সেটিংস' },
    route: '/integrations | /settings',
    summary: {
      en: 'SSRF-hardened outbound webhook dispatcher, team invite codes, RBAC matrix, custom attributes, and audit logs.',
      bn: 'SSRF-নিরাপদ ওয়েববুক ডিসপ্যাচার, টিম ইনভাইট, রোল ম্যাট্রিক্স, কাস্টম ফিল্ড ও সিকিউরিটি অডিট লগ।',
    },
  },
];

export const ROADMAP_PHASES: RoadmapPhase[] = [
  {
    phase: 'Phase 1',
    status: 'Completed',
    title: { en: 'Foundation, Auth & Multi-Tenant RBAC', bn: 'ফাউন্ডেশন, অথেনটিকেশন এবং মাল্টি-টেন্যান্ট RBAC' },
    timeline: 'Week 1',
    items: [
      {
        en: 'React 19 + TypeScript + Vite 8 + Tailwind CSS v4 architecture and responsive AppShell layout.',
        bn: 'React 19, TypeScript, Vite 8 এবং Tailwind CSS v4 দিয়ে মূল অ্যাপ ও রেসপন্সিভ সাইডবার লেআউট তৈরি।',
      },
      {
        en: 'Firebase Authentication (Google Sign-In, Email/Password, Email Verification Gate, Password Reset) + Workspace Onboarding.',
        bn: 'Firebase অথেনটিকেশন (Google ও Email/Password, ইমেইল ভেরিফিকেশন গেট, পাসওয়ার্ড রিসেট) ও ওয়ার্কস্পেস অনবোর্ডিং।',
      },
      {
        en: 'Strict Firestore Security Rules enforcing 5-tier RBAC (Owner, Admin, Manager, Member, Viewer) and field validation.',
        bn: '৫-স্তরের RBAC (Owner, Admin, Manager, Member, Viewer) এবং সার্ভার-লেভেল ডেটা ভ্যালিডেশনের জন্য Firestore Rules।',
      },
    ],
  },
  {
    phase: 'Phase 2',
    status: 'Completed',
    title: { en: 'Core CRM Entities & Custom Lists', bn: 'মূল CRM রেকর্ড ও কাস্টম লিস্ট গ্রিড' },
    timeline: 'Week 2',
    items: [
      {
        en: 'Contacts & Companies directories with CSV import/export, duplicate detection & merge, bulk actions, and custom attributes.',
        bn: 'কন্টাক্ট ও কোম্পানি ডিরেক্টরি, CSV ইমপোর্ট/এক্সপোর্ট, ডুপ্লিকেট মার্জ এবং কাস্টম ফিল্ড সাপোর্ট।',
      },
      {
        en: 'Attio-inspired Custom Lists with dynamic columns (currency, select, date, checkbox, relation), inline editing, and saved views.',
        bn: 'কাস্টম কলাম, ইনলাইন সেল এডিটিং, গ্রুপিং ও সেভড ফিল্টার ভিউসহ ফ্লেক্সিবল লিস্ট সিস্টেম।',
      },
    ],
  },
  {
    phase: 'Phase 3',
    status: 'Completed',
    title: { en: 'Deals Pipeline, Tasks & Collaboration', bn: 'ডিল পাইপলাইন, টাস্ক ও টিম কোলাবোরেশন' },
    timeline: 'Week 3',
    items: [
      {
        en: 'Drag-and-drop Kanban sales pipeline using @dnd-kit, probability forecasting, and configurable pipeline stages.',
        bn: '@dnd-kit ভিত্তিক ড্র্যাগ-অ্যান্ড-ড্রপ কানবান ডিল বোর্ড এবং কাস্টমাইজেবল পাইপলাইন স্টেজ।',
      },
      {
        en: 'Tasks, Calendar Meetings, Activities timeline, rich Notes, Comments, and real-time Notifications.',
        bn: 'টাস্ক, ক্যালেন্ডার মিটিং, অ্যাক্টিভিটি টাইমলাইন, নোট, কমেন্ট এবং রিয়েল-টাইম নোটিফিকেশন।',
      },
    ],
  },
  {
    phase: 'Phase 4',
    status: 'Completed',
    title: { en: 'Automations, Reporting & Server-Side Gemini AI', bn: 'অটোমেশন ইঞ্জিন, রিপোর্ট ও সার্ভার-সাইড Gemini AI' },
    timeline: 'Week 4',
    items: [
      {
        en: 'Trigger-Condition-Action workflow engine with real execution logs and automated task/tag/owner/activity actions.',
        bn: 'ট্রিগার-কন্ডিশন-অ্যাকশন ভিত্তিক ওয়ার্কফ্লো অটোমেশন ইঞ্জিন ও এক্সিকিউশন হিস্ট্রি লগ।',
      },
      {
        en: 'Express backend proxy verifying Firebase JWTs via JWKS and calling Gemini AI (gemini-4-hydrogen) for executive briefs, email drafts, and pipeline insights.',
        bn: 'Express সার্ভারে Firebase টোকেন যাচাই করে Gemini AI-এর মাধ্যমে ব্রিফ, ইমেইল ড্রাফট ও পাইপলাইন ইনসাইট তৈরি।',
      },
    ],
  },
  {
    phase: 'Phase 5',
    status: 'Completed',
    title: { en: 'Security Hardening, SSRF Protection & Demo Sandbox', bn: 'সিকিউরিটি হার্ডেনিং, SSRF সুরক্ষা ও ডেমো স্যান্ডবক্স' },
    timeline: 'Week 5',
    items: [
      {
        en: 'DNS-validated SSRF guard on outbound webhooks, IP rate limiting, Zod payload validation, and single-field Firestore queries without index deadlocks.',
        bn: 'ওয়েববুকে SSRF প্রতিরোধ, রেট লিমিটিং, Zod ভ্যালিডেশন এবং ইনডেক্স-নিরাপদ Firestore কোয়েরি অপ্টিমাইজেশন।',
      },
      {
        en: 'LocalStorage-backed Instant Demo Sandbox featuring Owner Md. Ziad Hossain plus Manager, Member, and Viewer personas.',
        bn: 'Owner হিসেবে Md. Ziad Hossain সহ Manager, Member এবং Viewer রোল টেস্ট করার জন্য সম্পূর্ণ ডেমো স্যান্ডবক্স।',
      },
    ],
  },
  {
    phase: 'Phase 6',
    status: 'Planned',
    title: { en: 'Future Scale: 2-Way Email Sync, Billing & Mobile PWA', bn: 'ভবিষ্যৎ পরিকল্পনা: ইমেইল সিঙ্ক, বিলিং ও মোবাইল অ্যাপ' },
    timeline: 'Next Quarter',
    items: [
      {
        en: 'Two-way Gmail/Outlook OAuth thread synchronization and Google Calendar bi-directional webhook sync.',
        bn: 'Gmail/Outlook ও Google Calendar-এর সাথে দুই-মুখী রিয়েল-টাইম ইমেইল ও মিটিং সিঙ্ক।',
      },
      {
        en: 'Stripe seat-based subscription billing, automated scheduled PDF report emails, and offline-capable PWA / mobile app.',
        bn: 'Stripe সাবস্ক্রিপশন বিলিং, অটোমেটেড ইমেইল রিপোর্ট এবং অফলাইন-সক্ষম PWA মোবাইল অভিজ্ঞতা।',
      },
    ],
  },
];

export const VIVA_QA: VivaQuestionItem[] = [
  {
    id: 1,
    category: { en: 'Project Concept & Vision', bn: 'প্রজেক্টের ধারণা ও লক্ষ্য' },
    question: {
      en: 'What is Kestrel CRM and what problem does it solve?',
      bn: 'Kestrel CRM কী এবং এটি কী সমস্যার সমাধান করে?',
    },
    answer: {
      en: 'Kestrel CRM is a multi-tenant B2B Customer Relationship Management platform inspired by modern flexible CRMs like Attio. Traditional CRMs are rigid and force teams into fixed schemas; Kestrel solves this by combining structured Contacts, Companies, and Deals with customizable object Lists, dynamic custom attributes, real-time collaboration, workflow automations, and AI-powered executive insights.',
      bn: 'Kestrel CRM হলো একটি আধুনিক মাল্টি-টেন্যান্ট B2B কাস্টমার রিলেশনশিপ ম্যানেজমেন্ট প্ল্যাটফর্ম। প্রচলিত CRM সফটওয়্যারগুলো সাধারণত খুব অনমনীয় হয়; Kestrel সেই সমস্যা সমাধান করে কন্টাক্ট, কোম্পানি ও ডিল ম্যানেজমেন্টের পাশাপাশি ডাইনামিক কাস্টম লিস্ট, কাস্টম ফিল্ড, রিয়েল-টাইম কোলাবোরেশন, অটোমেশন এবং AI-ভিত্তিক বিশ্লেষণ একসাথে প্রদান করে।',
    },
  },
  {
    id: 2,
    category: { en: 'Project Concept & Vision', bn: 'প্রজেক্টের ধারণা ও লক্ষ্য' },
    question: {
      en: 'Who are the target users and what are the 5 roles in a workspace?',
      bn: 'এই সিস্টেমের ব্যবহারকারী কারা এবং ওয়ার্কস্পেসের ৫টি রোল কী কী?',
    },
    answer: {
      en: 'Target users are B2B sales teams, revenue operations (RevOps), founders, and account managers. The 5 workspace roles are Owner (e.g., Md. Ziad Hossain in the demo), Admin, Manager, Member, and Viewer—each with progressively scoped permissions enforced in both React UI and Firestore Security Rules.',
      bn: 'B2B সেলস টিম, রেভিনিউ অপারেশনস, ফাউন্ডার এবং অ্যাকাউন্ট ম্যানেজাররা এর মূল ব্যবহারকারী। এখানে ৫টি রোল আছে: Owner (ডেমোতে Md. Ziad Hossain), Admin, Manager, Member এবং Viewer—যাদের ক্ষমতা ফ্রন্টএন্ড এবং Firestore Security Rules উভয় জায়গাতেই নিয়ন্ত্রিত।',
    },
  },
  {
    id: 3,
    category: { en: 'System Architecture', bn: 'সিস্টেম আর্কিটেকচার' },
    question: {
      en: 'Explain the overall client-server-database architecture of Kestrel CRM.',
      bn: 'Kestrel CRM-এর সামগ্রিক ক্লায়েন্ট-সার্ভার-ডেটাবেস আর্কিটেকচার ব্যাখ্যা করো।',
    },
    answer: {
      en: 'It uses a hybrid full-stack architecture: the React 19 SPA communicates directly with Firebase Authentication and Cloud Firestore for real-time workspace synchronization (via onSnapshot listeners), while sensitive operations—such as Gemini AI inference and outbound HTTP webhook dispatch—are routed through an Express.js backend (server.ts) running on port 3000 with Vite middlewares in development and static dist serving in production.',
      bn: 'এটি একটি হাইব্রিড ফুল-স্ট্যাক আর্কিটেকচার ব্যবহার করে: React 19 ফ্রন্টএন্ড রিয়েল-টাইম ডেটা সিঙ্কের জন্য সরাসরি Firebase Auth ও Cloud Firestore-এর সাথে যুক্ত থাকে, আর সংবেদনশীল কাজ—যেমন Gemini AI কল ও আউটবাউন্ড ওয়েববুক—Express.js ব্যাকএন্ড (server.ts)-এর মাধ্যমে নিরাপদে পরিচালিত হয়।',
    },
  },
  {
    id: 4,
    category: { en: 'System Architecture', bn: 'সিস্টেম আর্কিটেকচার' },
    question: {
      en: 'Why did you use a Node/Express backend instead of calling Gemini AI directly from the React frontend?',
      bn: 'সরাসরি React ফ্রন্টএন্ড থেকে Gemini AI কল না করে কেন Node/Express ব্যাকএন্ড ব্যবহার করা হয়েছে?',
    },
    answer: {
      en: 'Calling Gemini directly from the browser would expose the GEMINI_API_KEY in client-side JavaScript bundles, allowing anyone to steal and abuse the quota. Routing AI calls through /api/ai/* keeps GEMINI_API_KEY strictly on the server, enforces Firebase ID token verification, applies per-IP rate limiting, and validates input/output schemas with Zod.',
      bn: 'ব্রাউজার থেকে সরাসরি Gemini কল করলে GEMINI_API_KEY ক্লায়েন্ট বান্ডেলে ফাঁস হয়ে যেত। সার্ভার-সাইড /api/ai/* রাউটের মাধ্যমে কল করায় API কী সার্ভারে সুরক্ষিত থাকে, Firebase টোকেন যাচাই করা যায়, রেট লিমিট প্রয়োগ হয় এবং Zod দিয়ে ডেটা ভ্যালিডেশন করা সম্ভব হয়।',
    },
  },
  {
    id: 5,
    category: { en: 'Frontend Engineering', bn: 'ফ্রন্টএন্ড ইঞ্জিনিয়ারিং' },
    question: {
      en: 'How is global state managed across authentication and workspaces?',
      bn: 'অথেনটিকেশন এবং ওয়ার্কস্পেসের গ্লোবাল স্টেট কীভাবে ম্যানেজ করা হয়েছে?',
    },
    answer: {
      en: 'We separate concerns into three React Context providers: ThemeProvider (light/dark persistence), AuthProvider (Firebase auth listener + Demo Sandbox persona switching), and WorkspaceProvider (subscribes to the active workspace and its 18 subcollections via Firestore onSnapshot or demoStore listeners). TanStack Query handles async caching needs alongside real-time streams.',
      bn: 'আমরা তিনটি আলাদা React Context ব্যবহার করেছি: ThemeProvider (লাইট/ডার্ক থিম), AuthProvider (Firebase অথেনটিকেশন ও ডেমো পার্সোনা) এবং WorkspaceProvider (সক্রিয় ওয়ার্কস্পেস ও এর ১৮টি সাব-কালেকশনের রিয়েল-টাইম সাবস্ক্রিপশন)।',
    },
  },
  {
    id: 6,
    category: { en: 'Frontend Engineering', bn: 'ফ্রন্টএন্ড ইঞ্জিনিয়ারিং' },
    question: {
      en: 'How does the Kanban Drag-and-Drop Deals board work?',
      bn: 'ডিলসের কানবান ড্র্যাগ-অ্যান্ড-ড্রপ বোর্ড কীভাবে কাজ করে?',
    },
    answer: {
      en: 'The Deals pipeline uses @dnd-kit/core (DndContext, PointerSensor with 6px activation constraint, useDraggable, useDroppable). When a deal card is dropped onto a stage column, updateDealStage updates the deal stage and probability in Firestore/demoStore, logs a deal_update activity on the timeline, and triggers deal_stage_changed automations.',
      bn: 'ডিল বোর্ডটি @dnd-kit/core দিয়ে তৈরি। একটি ডিল কার্ড ড্র্যাগ করে নতুন স্টেজ কলামে ড্রপ করলে updateDealStage ফাংশন ডিলের স্টেজ ও প্রোবাবিলিটি আপডেট করে, টাইমলাইনে অ্যাক্টিভিটি লগ করে এবং deal_stage_changed অটোমেশন চালু করে।',
    },
  },
  {
    id: 7,
    category: { en: 'Frontend Engineering', bn: 'ফ্রন্টএন্ড ইঞ্জিনিয়ারিং' },
    question: {
      en: 'What are React Rules of Hooks bugs and how did you prevent them in pages like ListDetailPage?',
      bn: 'React Rules of Hooks এরর কী এবং ListDetailPage-এ এটি কীভাবে সমাধান করা হয়েছে?',
    },
    answer: {
      en: 'React requires all hooks (useState, useMemo, useEffect) to execute in the exact same order on every render. Calling useMemo after an early return (like if (!list) return ...) crashes React when data loads asynchronously. We placed all useMemo hooks unconditionally before any early return statements.',
      bn: 'React-এ প্রতিটি রেন্ডারে সব হুক (useState, useMemo, useEffect) একই ক্রমে কল হতে হয়। আর্লি রিটার্নের (if (!list) return) পরে useMemo ব্যবহার করলে ডেটা লোড হওয়ার সময় অ্যাপ ক্র্যাশ করে। তাই সব হুককে আর্লি রিটার্নের আগে রাখা হয়েছে।',
    },
  },
  {
    id: 8,
    category: { en: 'Database & Firestore', bn: 'ডেটাবেস ও ফায়ারস্টোর' },
    question: {
      en: 'How is the Firestore database structured for multi-tenancy?',
      bn: 'মাল্টি-টেন্যান্ট সাপোর্টের জন্য Firestore ডেটাবেস কীভাবে সাজানো হয়েছে?',
    },
    answer: {
      en: 'Data is partitioned by workspaceId under /workspaces/{workspaceId}/... subcollections (members, invites, contacts, companies, pipelines, deals, activities, tasks, notes, comments, lists, listRecords, customAttributes, savedViews, automations, automationLogs, notifications, integrations, reports, auditLogs). User profiles and membership indexes live under /users/{uid}/memberships/{workspaceId} for fast workspace discovery.',
      bn: 'সমস্ত CRM ডেটা /workspaces/{workspaceId}/... সাব-কালেকশনের অধীনে workspaceId দ্বারা আলাদা করা হয়েছে (যেমন contacts, companies, deals, lists, tasks ইত্যাদি), এবং দ্রুত ওয়ার্কস্পেস খোঁজার জন্য /users/{uid}/memberships/{workspaceId} ব্যবহার করা হয়েছে।',
    },
  },
  {
    id: 9,
    category: { en: 'Database & Firestore', bn: 'ডেটাবেস ও ফায়ারস্টোর' },
    question: {
      en: 'Why do Firestore queries filter with a single where("workspaceId", "==", workspaceId) and sort client-side?',
      bn: 'Firestore কোয়েরিতে শুধু workspaceId দিয়ে ফিল্টার করে কেন ক্লায়েন্ট-সাইডে সর্ট করা হয়েছে?',
    },
    answer: {
      en: 'Combining where("workspaceId", "==", ...) with orderBy("updatedAt", "desc") or multiple where clauses requires creating dozens of custom composite indexes in Firebase Console—otherwise queries throw failed-precondition errors at runtime. Using single-field queries with limit() and sorting in JavaScript eliminates composite index failures while keeping reads bounded.',
      bn: 'একাধিক where বা where-এর সাথে orderBy ব্যবহার করলে Firestore-এ কম্পোজিট ইনডেক্স তৈরি করা বাধ্যতামূলক হয়, নতুবা রানটাইমে এরর আসে। তাই সিঙ্গেল-ফিল্ড কোয়েরি ও limit() ব্যবহার করে জাভাস্ক্রিপ্টে সর্টিং করা হয়েছে যাতে কোনো ইনডেক্স এরর না হয়।',
    },
  },
  {
    id: 10,
    category: { en: 'Database & Firestore', bn: 'ডেটাবেস ও ফায়ারস্টোর' },
    question: {
      en: 'How do you handle clearing optional fields (like Company annualRevenue) in Firestore updates?',
      bn: 'Firestore আপডেটের সময় কোনো অপশনাল ফিল্ড (যেমন annualRevenue) মুছে ফেলতে হলে কী ব্যবহার করা হয়?',
    },
    answer: {
      en: 'Firestore rejects undefined values in updateDoc and treats null as a distinct type that can fail numeric Security Rule checks (val is number). We convert cleared numeric fields to Firestore deleteField() so the field is cleanly removed and passes Security Rules, while cleared optional strings pass "".',
      bn: 'Firestore updateDoc-এ undefined গ্রহণ করে না এবং সংখ্যা-ভিত্তিক ফিল্ডে null দিলে সিকিউরিটি রুল ফেল করতে পারে। তাই ফাঁকা করা সংখ্যার ফিল্ডের জন্য Firestore-এর deleteField() ব্যবহার করা হয়েছে যাতে ফিল্ডটি সঠিকভাবে মুছে যায়।',
    },
  },
  {
    id: 11,
    category: { en: 'Security & RBAC', bn: 'সিকিউরিটি ও RBAC' },
    question: {
      en: 'Why is frontend role checking not enough, and how do Firestore Security Rules enforce RBAC?',
      bn: 'শুধুমাত্র ফ্রন্টএন্ডে রোল চেক করা যথেষ্ট নয় কেন, এবং Firestore Security Rules কীভাবে RBAC নিশ্চিত করে?',
    },
    answer: {
      en: 'Frontend UI checks can be bypassed via browser DevTools or direct SDK calls. Our firestore.rules file starts with a global deny-all rule and verifies request.auth != null, email_verified == true, workspace membership via exists(), and exact role checks (memberRole in ["owner", "admin", ...]) plus strict field type, length, and key allowlists (hasAll / hasOnly) on every write.',
      bn: 'ব্রাউজার DevTools দিয়ে ফ্রন্টএন্ড চেক এড়ানো সম্ভব। তাই firestore.rules ফাইলে ডিফল্ট deny-all থেকে শুরু করে প্রতিবার ডেটা লেখা বা পড়ার সময় ইউজারের অথেনটিকেশন, ইমেইল ভেরিফিকেশন, মেম্বারশিপ, রোল এবং প্রতিটি ফিল্ডের ধরন ও দৈর্ঘ্য যাচাই করা হয়।',
    },
  },
  {
    id: 12,
    category: { en: 'Security & RBAC', bn: 'সিকিউরিটি ও RBAC' },
    question: {
      en: 'How does the Express server verify Firebase user authentication without Firebase Admin SDK service account keys?',
      bn: 'Firebase Admin SDK-এর সার্ভিস অ্যাকাউন্ট কী ছাড়াই Express সার্ভার কীভাবে Firebase টোকেন যাচাই করে?',
    },
    answer: {
      en: 'The Express server uses the jose library (jwtVerify + createRemoteJWKSet) to fetch Google public JWK keys from securetoken@system.gserviceaccount.com and cryptographically verify the Bearer Firebase ID token, checking both issuer (securetoken.google.com/{projectId}) and audience (projectId).',
      bn: 'Express সার্ভার jose লাইব্রেরি ব্যবহার করে Google-এর পাবলিক JWKS কী থেকে ক্রিপ্টোগ্রাফিকভাবে Bearer Firebase ID টোকেন যাচাই করে এবং টোকেনের issuer ও audience মিলিয়ে দেখে।',
    },
  },
  {
    id: 13,
    category: { en: 'Security & RBAC', bn: 'সিকিউরিটি ও RBAC' },
    question: {
      en: 'What is SSRF and how is /api/integrations/webhook-dispatch protected against it?',
      bn: 'SSRF আক্রমণ কী এবং ওয়েববুক ডিসপ্যাচারকে কীভাবে এর থেকে সুরক্ষিত করা হয়েছে?',
    },
    answer: {
      en: 'Server-Side Request Forgery (SSRF) occurs when an attacker tricks a server into making HTTP requests to internal/cloud metadata endpoints (like 169.254.169.254 or localhost). validateWebhookUrl() enforces http/https protocols, rejects internal hostnames, blocks private IPv4/IPv6 CIDRs, performs DNS lookup (dns.lookup) to reject domains resolving to private IPs, and applies an 8-second AbortController timeout.',
      bn: 'SSRF হলো এমন একটি আক্রমণ যেখানে হ্যাকার সার্ভারকে দিয়ে অভ্যন্তরীণ নেটওয়ার্ক বা ক্লাউড মেটাডেটা সার্ভারে (যেমন localhost বা 169.254.169.254) রিকোয়েস্ট পাঠায়। আমাদের validateWebhookUrl() ফাংশন ইন্টারনাল হোস্টনেম, প্রাইভেট IP ব্লক করে, DNS লুকআপ যাচাই করে এবং ৮ সেকেন্ডের টাইমআউট ব্যবহার করে।',
    },
  },
  {
    id: 14,
    category: { en: 'Security & RBAC', bn: 'সিকিউরিটি ও RBAC' },
    question: {
      en: 'How does the workspace invitation flow prevent unauthorized joins?',
      bn: 'ওয়ার্কস্পেস ইনভাইটেশন সিস্টেমে অননুমোদিত প্রবেশ কীভাবে আটকানো হয়?',
    },
    answer: {
      en: 'Invitations are email-locked: the invite document stores the invited email in lowercase and status ("pending"). When accepting an invite, both client validation and Firestore Security Rules verify that the authenticated user’s email matches invite.email, then atomically create the member doc, create the user membership doc, and mark the invite as "accepted" using a writeBatch.',
      bn: 'প্রতিটি ইনভাইট নির্দিষ্ট ইমেইলের সাথে লক করা থাকে। ইনভাইট গ্রহণ করার সময় ক্লায়েন্ট ও Firestore Rules উভয়ই যাচাই করে যে ব্যবহারকারীর ইমেইল এবং ইনভাইটের ইমেইল এক কিনা, তারপর writeBatch-এর মাধ্যমে অ্যাটমিকভাবে মেম্বারশিপ তৈরি ও ইনভাইট accepted করা হয়।',
    },
  },
  {
    id: 15,
    category: { en: 'AI Integration', bn: 'AI ইন্টিগ্রেশন' },
    question: {
      en: 'How is Google Gemini AI integrated and how do you guarantee structured UI responses?',
      bn: 'Google Gemini AI কীভাবে ইন্টিগ্রেট করা হয়েছে এবং আউটপুট ফরম্যাট কীভাবে নিশ্চিত করা হয়?',
    },
    answer: {
      en: 'We use the official @google/genai SDK on the server with model gemini-4-hydrogen. Every AI endpoint (/api/ai/brief, /api/ai/email-draft, /api/ai/pipeline-insights) configures responseMimeType: "application/json" and a strict responseSchema (Type.OBJECT / Type.ARRAY) so Gemini always returns predictable JSON fields ready for React rendering.',
      bn: 'সার্ভারে @google/genai SDK ও gemini-4-hydrogen মডেল ব্যবহার করা হয়েছে। প্রতিটি AI এন্ডপয়েন্টে responseMimeType: "application/json" এবং responseSchema নির্ধারণ করা থাকায় Gemini সর্বদা নির্ভুল JSON ফরম্যাটে উত্তর দেয়।',
    },
  },
  {
    id: 16,
    category: { en: 'AI Integration', bn: 'AI ইন্টিগ্রেশন' },
    question: {
      en: 'What happens to AI features in Demo Mode vs. Real Authenticated Mode?',
      bn: 'ডেমো মোড বনাম রিয়েল লগইন মোডে AI ফিচারগুলো কীভাবে কাজ করে?',
    },
    answer: {
      en: 'In Demo Mode (local sandbox without Firebase credentials), AI buttons display clearly labeled Demo Sandbox Previews computed from the sandbox data so reviewers can test UX safely. When signed in with a real Google or Email account, the app always calls the live /api/ai/* endpoints and never silently fakes AI output if GEMINI_API_KEY is missing—instead surfacing the real server error.',
      bn: 'ডেমো মোডে (যেখানে রিয়েল Firebase টোকেন নেই) স্যান্ডবক্স ডেটার ওপর ভিত্তি করে লেবেলযুক্ত ডেমো প্রিভিউ দেখানো হয়। কিন্তু রিয়েল Google বা Email অ্যাকাউন্টে লগইন করলে সবসময় লাইভ /api/ai/* এন্ডপয়েন্ট কল হয় এবং কোনো ফেক ফলব্যাক দেওয়া হয় না।',
    },
  },
  {
    id: 17,
    category: { en: 'Core Features & Workflows', bn: 'মূল ফিচার ও ওয়ার্কফ্লো' },
    question: {
      en: 'How does the Workflow Automations Engine execute rules?',
      bn: 'ওয়ার্কফ্লো অটোমেশন ইঞ্জিন কীভাবে নিয়মগুলো চালায়?',
    },
    answer: {
      en: 'When CRM mutations happen (contact_created, company_created, deal_created, deal_stage_changed, task_completed), evaluateAndRunAutomations fetches enabled rules matching the trigger, checks all condition operators (equals, not_equals, contains, gt, lt), executes actions (create_task, create_activity, send_notification, add_tag, update_record, assign_owner), increments runCount, and records success/skipped/error logs in automationLogs.',
      bn: 'যখন কোনো CRM ইভেন্ট (যেমন ডিল তৈরি বা স্টেজ পরিবর্তন) ঘটে, তখন evaluateAndRunAutomations সক্রিয় নিয়মগুলো খুঁজে কন্ডিশন (equals, gt, lt, contains) যাচাই করে, নির্ধারিত অ্যাকশন (টাস্ক তৈরি, ট্যাগ যোগ, নোটিফিকেশন) সম্পন্ন করে এবং automationLogs-এ ফলাফল সংরক্ষণ করে।',
    },
  },
  {
    id: 18,
    category: { en: 'Core Features & Workflows', bn: 'মূল ফিচার ও ওয়ার্কফ্লো' },
    question: {
      en: 'How do Custom Lists and Custom Attributes make the CRM flexible like Attio?',
      bn: 'কাস্টম লিস্ট ও কাস্টম অ্যাট্রিবিউট কীভাবে এই CRM-কে Attio-র মতো ফ্লেক্সিবল করে?',
    },
    answer: {
      en: 'Custom Attributes allow Managers/Admins to add 14 field types (text, currency, date, single_select, multi_select, checkbox, relation, etc.) to Contacts, Companies, or Deals. Custom Lists provide a spreadsheet-like workspace where teams define dynamic columns, edit cells inline, group rows, and persist filter/sort configurations as Saved Views.',
      bn: 'কাস্টম অ্যাট্রিবিউটের মাধ্যমে ১৪ ধরনের ফিল্ড (currency, date, select, checkbox ইত্যাদি) কন্টাক্ট, কোম্পানি বা ডিলে যোগ করা যায়। আর কাস্টম লিস্ট স্প্রেডশিটের মতো ডাইনামিক কলাম, ইনলাইন এডিট, গ্রুপিং ও সেভড ভিউ সুবিধা দেয়।',
    },
  },
  {
    id: 19,
    category: { en: 'Core Features & Workflows', bn: 'মূল ফিচার ও ওয়ার্কফ্লো' },
    question: {
      en: 'How does CSV Import, Export, and Duplicate Contact Merge work?',
      bn: 'CSV ইমপোর্ট, এক্সপোর্ট এবং ডুপ্লিকেট কন্টাক্ট মার্জ কীভাবে কাজ করে?',
    },
    answer: {
      en: 'parseCsv parses quoted CSV cells safely on the client, maps columns (name, email, phone, company, status), auto-links matching Companies, and persists contacts. Duplicate detection groups contacts sharing the same normalized email or full name, and Merge consolidates missing details/tags into the primary contact while deleting the duplicate.',
      bn: 'parseCsv ফাংশন কোটেশনসহ CSV ডেটা নিরাপদে পার্স করে, কোম্পানির সাথে লিঙ্ক করে এবং ডেটাবেসে সেভ করে। ডুপ্লিকেট ডিটেকশন একই ইমেইল বা নামের কন্টাক্ট চিহ্নিত করে এবং মার্জ অপশন দুটির তথ্য একত্র করে ডুপ্লিকেটটি মুছে দেয়।',
    },
  },
  {
    id: 20,
    category: { en: 'Demo Sandbox & Reliability', bn: 'ডেমো স্যান্ডবক্স ও নির্ভরযোগ্যতা' },
    question: {
      en: 'How does the Instant Demo Account system work without polluting the production Firestore database?',
      bn: 'প্রোডাকশন Firestore ডেটাবেস নষ্ট না করে ইনস্ট্যান্ট ডেমো অ্যাকাউন্ট কীভাবে কাজ করে?',
    },
    answer: {
      en: 'Demo accounts (starting with Owner Md. Ziad Hossain, plus Manager, Member, and Viewer) operate inside a dedicated localStorage-backed store (demoStore.ts) with workspace ID ws_acme_demo_sandbox. Every service function in crmService.ts checks isDemoWorkspaceId() and routes reads/writes to demoStore instead of Firestore, while WorkspaceContext locks real Firestore listeners when isDemoMode is true.',
      bn: 'ডেমো অ্যাকাউন্টগুলো (ওনার Md. Ziad Hossain সহ ৪টি রোল) localStorage-ভিত্তিক demoStore.ts-এ চলে। crmService.ts প্রতিটি অপারেশনে isDemoWorkspaceId() চেক করে ডেমো মোডে সব ডেটা লোকাল স্যান্ডবক্সে রাখে, ফলে আসল Firestore ডেটাবেসে কোনো প্রভাব পড়ে না।',
    },
  },
  {
    id: 21,
    category: { en: 'Demo Sandbox & Reliability', bn: 'ডেমো স্যান্ডবক্স ও নির্ভরযোগ্যতা' },
    question: {
      en: 'How does the application handle errors, React crashes, and member role synchronization?',
      bn: 'অ্যাপ্লিকেশনটি এরর হ্যান্ডলিং, ক্র্যাশ প্রতিরোধ এবং মেম্বার রোল সিঙ্ক কীভাবে করে?',
    },
    answer: {
      en: 'A top-level ErrorBoundary catches unexpected render errors and formats Firestore JSON diagnostics cleanly. Async actions use try/catch with getFriendlyErrorMessage() + Sonner toast notifications. Member role updates and removals use Firestore writeBatch to atomically update both /workspaces/{ws}/members/{uid} and /users/{uid}/memberships/{ws}.',
      bn: 'ErrorBoundary যেকোনো রেন্ডার ক্র্যাশ ধরে ইউজার-ফ্রেন্ডলি বার্তা দেখায়। অ্যাসিঙ্ক অ্যাকশনে try/catch ও toast.error ব্যবহৃত হয় এবং মেম্বার রোল পরিবর্তন বা রিমুভ করার সময় writeBatch দিয়ে দুটি কালেকশন একসাথে আপডেট করা হয়।',
    },
  },
  {
    id: 22,
    category: { en: 'Deployment & Performance', bn: 'ডিপ্লয়মেন্ট ও পারফরম্যান্স' },
    question: {
      en: 'How is Kestrel CRM built and deployed to Google Cloud Run?',
      bn: 'Kestrel CRM কীভাবে বিল্ড হয় এবং Google Cloud Run-এ ডিপ্লয় করা হয়?',
    },
    answer: {
      en: 'Running npm run build invokes Vite to bundle the React client into dist/ (and copy static assets/public PDFs). In production (NODE_ENV=production), node server.ts serves dist/ statically, handles SPA fallback routing (* -> index.html), exposes /api/* endpoints on port 3000 (or process.env.PORT), and connects to Cloud Firestore with deployed firestore.rules.',
      bn: 'npm run build কমান্ডটি Vite দিয়ে ক্লায়েন্ট কোড dist/ ফোল্ডারে বান্ডেল করে। প্রোডাকশনে node server.ts স্ট্যাটিক ফাইল সার্ভ করে, স্পা রাউটিং পরিচালনা করে এবং পোর্ট ৩০০০-এ /api/* এন্ডপয়েন্ট চালু রাখে।',
    },
  },
];
