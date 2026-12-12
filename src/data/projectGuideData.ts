export interface BilingualText {
  en: string;
  bn: string;
}

export interface PageDocumentation {
  pageName: BilingualText;
  route: string;
  uiMockupDesc: BilingualText;
  features: BilingualText[];
  howToUse: BilingualText[];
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
    en: 'Complete Project Documentation, Page-by-Page Manual, System Architecture, Roadmap & Viva Voce Q&A Guide',
    bn: 'সম্পূর্ণ প্রজেক্ট ডকুমেন্টেশন, পৃষ্ঠাভিত্তিক ম্যানুয়াল, সিস্টেম আর্কিটেকচার, রোডম্যাপ এবং ভাইভা প্রশ্নোত্তর গাইড',
  },
  overview: {
    en: 'Kestrel CRM is an enterprise-grade Customer Relationship Management platform built with React 19, TypeScript, Vite, Tailwind CSS, Express.js, Cloud Firestore, Firebase Authentication, and Google Gemini AI. It empowers revenue teams to manage contacts, companies, custom object lists, drag-and-drop sales pipelines, calendar meetings, workflow automations, and executive analytics under strict Role-Based Access Control (RBAC).',
    bn: 'Kestrel CRM হলো একটি এন্টারপ্রাইজ-মানের কাস্টমার রিলেশনশিপ ম্যানেজমেন্ট প্ল্যাটফর্ম যা React 19, TypeScript, Vite, Tailwind CSS, Express.js, Cloud Firestore, Firebase Authentication এবং Google Gemini AI দিয়ে তৈরি। এটি সেলস টিমকে কন্টাক্ট, কোম্পানি, কাস্টম লিস্ট, ড্র্যাগ-অ্যান্ড-ড্রপ ডিল পাইপলাইন, মিটিং, অটোমেশন এবং এক্সিকিউটিভ অ্যানালিটিক্স পরিচালনা করতে সাহায্য করে।',
  },
};

export const PAGES_MANUAL: PageDocumentation[] = [
  {
    pageName: { en: '1. Authentication & Sign In (/login)', bn: '১. অথেনটিকেশন ও সাইন ইন (/login)' },
    route: '/login',
    uiMockupDesc: {
      en: 'Clean centered card with Kestrel logo, Google OAuth button, Email/Password inputs, "Remember me", and Demo Sandbox quick login buttons.',
      bn: 'মাঝখানে কাস্টেল লোগো সহ কার্ড, গুগল ওয়ান-ট্যাপ/OAuth বাটন, ইমেইল-পাসওয়ার্ড ইনপুট এবং ডেমো স্যান্ডবক্স কুইক লগইন বাটন।',
    },
    features: [
      {
        en: 'Google One-Tap / Popup Authentication via Firebase Auth.',
        bn: 'ফায়ারবেস অথের মাধ্যমে গুগল পপআপ সাইন-ইন।',
      },
      {
        en: 'Email & Password login with server-side validation and error toasts.',
        bn: 'ইমেইল ও পাসওয়ার্ড দিয়ে লগইন এবং এ্যারর নোটিফিকেশন টোস্ট।',
      },
      {
        en: 'Demo Sandbox quick access for Owner (Md. Ziad Hossain), Managers (Al Fahad Bin Onick & Md. Masudur Rahman), Member, and Viewer.',
        bn: 'ওনার (Md. Ziad Hossain), ম্যানেজারগণ (Al Fahad Bin Onick ও Md. Masudur Rahman), মেম্বার এবং ভিউয়ার হিসেবে এক ক্লিকে ডেমো স্যান্ডবক্স টেস্ট করার সুবিধা।',
      },
    ],
    howToUse: [
      {
        en: 'Enter your registered email and password, or click "Continue with Google", or click one of the Demo Persona buttons to instantly test the CRM.',
        bn: 'আপনার রেজিস্টার্ড ইমেইল ও পাসওয়ার্ড দিন অথবা "Continue with Google" ক্লিক করুন অথবা যেকোনো ডেমো পার্সোনা সিলেক্ট করে সরাসরি প্রবেশ করুন।',
      },
    ],
  },
  {
    pageName: { en: '2. User Registration & Onboarding (/signup)', bn: '২. ইউজার রেজিস্ট্রেশন ও অনবোর্ডিং (/signup)' },
    route: '/signup',
    uiMockupDesc: {
      en: 'Split-screen layout with product feature highlights on the left and registration form on the right.',
      bn: 'বামে প্রজেক্ট ফিচারের হাইলাইট এবং ডানে রেজিস্ট্রেশন ফর্মের স্প্লিট-স্কিন লেআউট।',
    },
    features: [
      {
        en: 'New account creation with password strength verification.',
        bn: 'পাসওয়ার্ড সিকিউরিটি চেকসহ নতুন অ্যাকাউন্ট তৈরি।',
      },
      {
        en: 'Automatic default Workspace creation ("Acme Corp Sandbox") upon sign-up.',
        bn: 'সাইন-আপের সাথে সাথেই স্বয়ংক্রিয়ভাবে নতুন ওয়ার্কস্পেস ("Acme Corp Sandbox") তৈরি।',
      },
      {
        en: 'Email verification trigger complying with Firestore Security Rules.',
        bn: 'ফায়ারবেস সিকিউরিটি রুলস মেনে ইমেইল ভেরিফিকেশন ট্রিগার।',
      },
    ],
    howToUse: [
      {
        en: 'Fill in your Full Name, Work Email, and secure Password, then click "Create Workspace & Account".',
        bn: 'আপনার পূর্ণ নাম, ওয়ার্ক ইমেইল এবং পাসওয়ার্ড দিয়ে "Create Workspace & Account" এ ক্লিক করুন।',
      },
    ],
  },
  {
    pageName: { en: '3. Executive Dashboard (/dashboard)', bn: '৩. এক্সিকিউটিভ ড্যাশবোর্ড (/dashboard)' },
    route: '/dashboard',
    uiMockupDesc: {
      en: 'Header with date range filter and export button. 4 KPI metric cards at top, Recharts Area revenue chart and Bar stage funnel in middle, and recent activities / pending tasks at bottom.',
      bn: 'উপরে ডেট রেঞ্জ ফিল্টার ও এক্সপোর্ট বাটন। উপরে ৪টি KPI কার্ড, মাঝে রেভিনিউ এরিয়া চার্ট ও পাইপলাইন ফানেল, এবং নিচে রিয়েল-টাইম অ্যাক্টিভিটি ও টাস্ক লিস্ট।',
    },
    features: [
      {
        en: 'Real-time KPI metric cards (Total Contacts, Companies, Active Deals, Total Revenue).',
        bn: 'রিয়েল-টাইম কেপিআই কার্ড (মোট কন্টাক্ট, কোম্পানি, সক্রিয় ডিল, মোট রেভিনিউ)।',
      },
      {
        en: 'Interactive Recharts visualizations (Monthly Revenue Growth & Deals by Stage Funnel).',
        bn: 'মাসিক রেভিনিউ গ্রোথ এবং ডিল স্টেজ ফানেল চার্ট।',
      },
      {
        en: 'Quick action links to create contacts, deals, or schedule meetings.',
        bn: 'নতুন কন্টাক্ট, ডিল বা মিটিং তৈরির কুইক অ্যাকশন বাটন।',
      },
    ],
    howToUse: [
      {
        en: 'View business health at a glance, click any chart or metric to drill down, or use date filters to adjust reporting period.',
        bn: 'এক নজরে ব্যবসার অবস্থা দেখুন, যেকোনো চার্টে ক্লিক করে বিস্তারিত জানুন অথবা ডেট ফিল্টার পরিবর্তন করুন।',
      },
    ],
  },
  {
    pageName: { en: '4. Contacts Directory & 360° Profile (/contacts, /contacts/:id)', bn: '৪. কন্টাক্ট ডিরেক্টরি ও ৩৬০° প্রোফাইল (/contacts, /contacts/:id)' },
    route: '/contacts',
    uiMockupDesc: {
      en: 'Table view with avatar, name, email, company, job title, tags, and status. Top bar with search input, filter dropdowns, CSV import/export, and "Add Contact" modal.',
      bn: 'অ্যাভাটার, নাম, ইমেইল, কোম্পানি, পদবী, ট্যাগ ও স্ট্যাটাস সহ ডেট টেবিল। সার্চ বার, ফিল্টার ড্রপডাউন এবং CSV ইমপোর্ট/এক্সপোর্ট বাটন।',
    },
    features: [
      {
        en: 'Full CRUD with search, sorting, tag filtering, and bulk selection.',
        bn: 'সার্চ, সর্টিং, ট্যাগ ফিল্টার এবং বাল্ক সিলেকশনসহ সম্পূর্ণ CRUD সুবিধা।',
      },
      {
        en: 'CSV Import and Export with safe cell parsing.',
        bn: 'নিরাপদ পার্সিংসহ CSV ফাইল ইমপোর্ট এবং এক্সপোর্ট।',
      },
      {
        en: 'Contact Detail view with timeline, notes, tasks, emails, and Gemini AI email draft assistant.',
        bn: 'কন্টাক্ট ডিটেইল পেজে টাইমলাইন, নোট, টাস্ক এবং Gemini AI ইমেইল ড্রাফট জেনারেটর।',
      },
    ],
    howToUse: [
      {
        en: 'Click "Add Contact" to create a record. Click any contact row to open their 360° profile, add notes, log calls, or generate AI emails.',
        bn: '"Add Contact" ক্লিক করে নতুন কন্টাক্ট যোগ করুন। যেকোনো কন্টাক্টে ক্লিক করে তার ৩৬০° প্রোফাইল খুলে নোট, কল বা AI ইমেইল ড্রাফট তৈরি করুন।',
      },
    ],
  },
  {
    pageName: { en: '5. Companies Database & Account Page (/companies, /companies/:id)', bn: '৫. কোম্পানি ডেটাবেস ও অ্যাকাউন্ট পেজ (/companies, /companies/:id)' },
    route: '/companies',
    uiMockupDesc: {
      en: 'Company cards/table with logo, website, industry, employee size, annual revenue, and associated contacts count.',
      bn: 'কোম্পানি লোগো, ওয়েবসাইট, ইন্ডাস্ট্রি, কর্মী সংখ্যা, বার্ষিক আয় এবং যুক্ত কন্টাক্ট সংখ্যা সহ কোম্পানি কার্ড/টেবিল।',
    },
    features: [
      {
        en: 'Organization profiles linked to multiple contacts and deals.',
        bn: 'একাধিক কন্টাক্ট ও ডিলের সাথে যুক্ত অর্গানাইজেশন প্রোফাইল।',
      },
      {
        en: 'Annual revenue and industry classification filters.',
        bn: 'বার্ষিক আয় এবং ইন্ডাস্ট্রি অনুযায়ী ফিল্টার করার সুবিধা।',
      },
      {
        en: 'AI Account Brief generator summarizing company history and open opportunities.',
        bn: 'কোম্পানির ইতিহাস ও খোলা সুযোগগুলো সারাংশ করতে AI অ্যাকাউন্ট ব্রিফ জেনারেটর।',
      },
    ],
    howToUse: [
      {
        en: 'Add company details, link associated contacts, and view aggregated deal values and recent activities.',
        bn: 'কোম্পানির তথ্য যোগ করুন, যুক্ত কন্টাক্টগুলো লিংক করুন এবং মোট ডিল ভ্যালু ও অ্যাক্টিভিটি দেখুন।',
      },
    ],
  },
  {
    pageName: { en: '6. Custom Lists & Spreadsheet Grid (/lists/:id)', bn: '৬. কাস্টম লিস্ট ও স্প্রেডশিট গ্রিড (/lists/:id)' },
    route: '/lists/:id',
    uiMockupDesc: {
      en: 'Spreadsheet-like grid with dynamic typed columns (Text, Currency, Select, Date, Checkbox), inline cell editing, and view tabs.',
      bn: 'ডাইনামিক কলাম (টেক্সট, কারেন্সি, সিলেক্ট, তারিখ, চেকবক্স) সহ স্প্রেডশিটের মতো গ্রিড এবং ইনলাইন সেল এডিটিং।',
    },
    features: [
      {
        en: 'Attio-style flexible database with custom attribute column creation.',
        bn: 'Attio-স্টাইল ফ্লেক্সিবল ডেটাবেস যেখানে নতুন কাস্টম কলাম তৈরি করা যায়।',
      },
      {
        en: 'Inline cell editing with instant Firestore persistence.',
        bn: 'ইনলাইন সেল এডিট যা সাথে সাথে ফায়ারস্টোরে সেভ হয়।',
      },
      {
        en: 'Saved Views and multi-condition filtering.',
        bn: 'সেভড ভিউ এবং একাধিক শর্তে ফিল্টার করার সুবিধা।',
      },
    ],
    howToUse: [
      {
        en: 'Create a custom list, click "+" to add custom typed columns, and edit cell values directly inline like Excel or Airtable.',
        bn: 'একটি কাস্টম লিস্ট তৈরি করুন, "+" এ ক্লিক করে নতুন কলাম যোগ করুন এবং এক্সেল বা এয়ারটেবলের মতো সরাসরি সেলে লিখে এডিট করুন।',
      },
    ],
  },
  {
    pageName: { en: '7. Sales Pipeline & Kanban Deal Board (/deals, /deals/:id)', bn: '৭. সেলস পাইপলাইন ও কানবান ডিল বোর্ড (/deals, /deals/:id)' },
    route: '/deals',
    uiMockupDesc: {
      en: 'Kanban board with columns for Lead, Qualified, Meeting Scheduled, Proposal Sent, Negotiation, Won, and Lost. Deal cards showing value, company, and owner avatar.',
      bn: 'লিড, কোয়ালিফাইড, মিটিং, প্রপোজাল, নেগোসিয়েশন, ওয়ান ও লস্ট স্টেজ কলামসহ কানবান বোর্ড। ডিল কার্ডে ভ্যালু ও ওনারের ছবি।',
    },
    features: [
      {
        en: 'Drag-and-drop stage movement powered by @dnd-kit.',
        bn: '@dnd-kit দিয়ে তৈরি ড্র্যাগ-энд-ড্রপ স্টেজ পরিবর্তন।',
      },
      {
        en: 'Probability-weighted revenue forecasting in header.',
        bn: 'প্রোবাবিলিটি-ওয়েটেড রেভিনিউ ফোরকাস্ট ক্যালকুলেশন।',
      },
      {
        en: 'Deal detail drawer with activity timeline, notes, and stage history.',
        bn: 'অ্যাক্টিভিটি টাইমলাইন, নোট ও স্টেজ হিস্ট্রি সহ ডিল ডিটেইল ড্রয়ার।',
      },
    ],
    howToUse: [
      {
        en: 'Drag any deal card from one stage column to another to update its progress, or click a deal to view its full timeline and notes.',
        bn: 'যেকোনো ডিল কার্ড এক স্টেজ থেকে অন্য স্টেজে টেনে নিন (Drag and drop) অথবা ডিলে ক্লিক করে পূর্ণাঙ্গ তথ্য দেখুন।',
      },
    ],
  },
  {
    pageName: { en: '8. Tasks & Calendar Meeting Management (/tasks, /calendar)', bn: '৮. টাস্ক ও ক্যালেন্ডার মিটিং ম্যানেজমেন্ট (/tasks, /calendar)' },
    route: '/tasks',
    uiMockupDesc: {
      en: 'Task board with status columns (To Do, In Progress, Completed) and priority badges. Calendar view with month/week grid of scheduled meetings.',
      bn: 'স্ট্যাটাস কলাম (To Do, In Progress, Completed) সহ টাস্ক বোর্ড এবং মিটিং শিডিউলের ক্যালেন্ডার ভিউ।',
    },
    features: [
      {
        en: 'Task assignment, due dates, priority levels, and related record linking.',
        bn: 'টাস্ক অ্যাসাইনমেন্ট, ডেডলাইন, প্রায়োরিটি এবং কন্টাক্ট/ডিলের সাথে লিংক।',
      },
      {
        en: 'Calendar view showing upcoming customer meetings and follow-ups.',
        bn: 'আসন্ন কাস্টমার মিটিং ও ফলো-আপ দেখানোর ক্যালেন্ডার ভিউ।',
      },
    ],
    howToUse: [
      {
        en: 'Create tasks, assign team members, set due dates, and mark them complete when done. Switch to Calendar view to check daily schedule.',
        bn: 'টাস্ক তৈরি করুন, টিম মেম্বার অ্যাসাইন করুন, ডেডলাইন দিন এবং কাজ শেষ হলে কমপ্লিট মার্ক করুন।',
      },
    ],
  },
  {
    pageName: { en: '9. Activity & Relationship Timeline (/activities)', bn: '৯. অ্যাক্টিভিটি ও রিলেশনশিপ টাইমলাইন (/activities)' },
    route: '/activities',
    uiMockupDesc: {
      en: 'Chronological feed of all interactions (Calls, Emails, Meetings, Notes, Deal Updates) with author avatars and timestamp badges.',
      bn: 'কল, ইমেইল, মিটিং, নোট এবং ডিল আপডেটের ক্রোনোলজিক্যাল ফিড ও টাইমস্ট্যাম্প ব্যাজ।',
    },
    features: [
      {
        en: 'Centralized workspace interaction log linked to contacts and companies.',
        bn: 'কন্টাক্ট ও কোম্পানির সাথে যুক্ত সেন্ট্রলাইজড অ্যাক্টিভিটি লগ।',
      },
      {
        en: 'Activity filter by type and author.',
        bn: 'টাইপ এবং লেখক অনুযায়ী অ্যাক্টিভিটি ফিল্টার করার সুবিধা।',
      },
    ],
    howToUse: [
      {
        en: 'Review all customer touches across the entire team in one unified timeline feed.',
        bn: 'পুরো টিমের কাস্টমারদের সাথে যোগাযোগের সব হিস্ট্রি একসাথে টাইমলাইনে দেখুন।',
      },
    ],
  },
  {
    pageName: { en: '10. Reports & AI Pipeline Insights (/reports)', bn: '১০. রিপোর্ট ও এআই পাইপলাইন ইনসাইটস (/reports)' },
    route: '/reports',
    uiMockupDesc: {
      en: 'Analytics hub with metric selector, interactive charts (Bar, Line, Area, Pie), Print / PDF export, and Gemini AI pipeline diagnostic box.',
      bn: 'মেট্রিক সিলেক্টর, ইন্টারঅ্যাক্টিভ চার্ট (বার, লাইন, এরিয়া, পাই), প্রিন্ট/PDF এক্সপোর্ট এবং Gemini AI পাইপলাইন ডায়াগনস্টিক বক্স।',
    },
    features: [
      {
        en: '7 executive report metrics across multiple chart types.',
        bn: 'একাধিক চার্ট টাইপসহ ৭ ধরনের এক্সিকিউটিভ রিপোর্ট মেট্রিক।',
      },
      {
        en: 'Gemini AI automated pipeline health analysis and growth recommendations.',
        bn: 'Gemini AI দ্বারা স্বয়ংক্রিয় পাইপলাইন স্বাস্থ্য বিশ্লেষণ ও পরামর্শ।',
      },
    ],
    howToUse: [
      {
        en: 'Select report metrics, view interactive charts, click "Generate AI Insights" for executive summaries, or export reports to PDF.',
        bn: 'রিপোর্ট মেট্রিক সিলেক্ট করুন, চার্ট দেখুন, "Generate AI Insights" এ ক্লিক করে এআই বিশ্লেষণ নিন অথবা PDF এক্সপোর্ট করুন।',
      },
    ],
  },
  {
    pageName: { en: '11. Workflow Automations Engine (/automations)', bn: '১১. ওয়ার্কফ্লো অটোমেশন ইঞ্জিন (/automations)' },
    route: '/automations',
    uiMockupDesc: {
      en: 'Rule builder interface showing Trigger -> Condition -> Action flows, active toggles, and execution logs history.',
      bn: 'ট্রিগার -> কন্ডিশন -> অ্যাকশন ফ্লো দেখানো রুল বিল্ডার ইন্টারফেস এবং এক্সিকিউশন লগ হিস্ট্রি।',
    },
    features: [
      {
        en: 'Automated triggers on contact creation, deal stage changes, or task completion.',
        bn: 'কন্টাক্ট তৈরি, ডিল স্টেজ পরিবর্তন বা টাস্ক সমাপ্তির ওপর অটোমেটেড ট্রিগার।',
      },
      {
        en: 'Actions: Create task, assign owner, add tag, send notification, or log activity.',
        bn: 'অ্যাকশন: টাস্ক তৈরি, ওনার অ্যাসাইন, ট্যাগ যোগ বা নোটিফিকেশন পাঠানো।',
      },
    ],
    howToUse: [
      {
        en: 'Create automation rules to eliminate repetitive manual data entry and keep your team aligned.',
        bn: 'রিপিটেটিভ ম্যানুয়াল কাজ কমানোর জন্য অটোমেশন রুল তৈরি করুন।',
      },
    ],
  },
  {
    pageName: { en: '12. Integrations & SSRF Webhooks (/integrations)', bn: '১২. ইন্টিগ্রেশন ও SSRF ওয়েববুক (/integrations)' },
    route: '/integrations',
    uiMockupDesc: {
      en: 'Integration catalog cards (Webhooks, Slack, Gmail, Calendar, API) with configuration modals and webhook test dispatcher.',
      bn: 'কনফিগারেশন মোডাল ও ওয়েববুক টেস্ট ডিসপ্যাচারসহ ইন্টিগ্রেশন ক্যাটালগ কার্ড।',
    },
    features: [
      {
        en: 'Outbound webhook dispatcher protected against Server-Side Request Forgery (SSRF).',
        bn: 'SSRF সুরক্ষা সহ আউটবাউন্ড ওয়েববুক ডিসপ্যাচার।',
      },
      {
        en: 'API key management and developer webhook payload logs.',
        bn: 'এপিআই কী ম্যানেজমেন্ট এবং ডেভেলপার ওয়েববুক পেলোড লগ।',
      },
    ],
    howToUse: [
      {
        en: 'Configure outbound webhooks to sync CRM events with external services safely.',
        bn: 'বাইরের সার্ভিসের সাথে CRM ইভেন্ট সিঙ্ক করতে ওয়েববুক কনফিগার করুন।',
      },
    ],
  },
  {
    pageName: { en: '13. Workspace Settings & RBAC Management (/settings)', bn: '১৩. ওয়ার্কস্পেস সেটিংস ও RBAC ম্যানেজমেন্ট (/settings)' },
    route: '/settings',
    uiMockupDesc: {
      en: 'Tabbed settings interface: Workspace Profile, Team Members table with role dropdowns, Invite Members modal, Custom Attributes manager, and Security Audit Logs.',
      bn: 'ট্যাবড সেটিংস ইন্টারফেস: ওয়ার্কস্পেস প্রোফাইল, টিম মেম্বার টেবিল, ইনভাইট মেম্বার মোডাল, কাস্টম ফিল্ড ম্যানেজার এবং অডিট লগ।',
    },
    features: [
      {
        en: '5-tier RBAC role assignment (Owner, Admin, Manager, Member, Viewer).',
        bn: '৫-স্তরের RBAC রোল অ্যাসাইনমেন্ট।',
      },
      {
        en: 'Email-locked invitation flow and member removal.',
        bn: 'ইমেইল-লকড ইনভাইটেশন ফ্লো এবং মেম্বার রিমুভাল।',
      },
      {
        en: 'Custom attribute schema manager for extending CRM data models.',
        bn: 'CRM ডেটা মডেল প্রসারিত করার জন্য কাস্টম অ্যাট্রিবিউট স্কিমা ম্যানেজার।',
      },
    ],
    howToUse: [
      {
        en: 'Manage your team, invite new colleagues, assign permissions, and customize data attributes.',
        bn: 'আপনার টিম ম্যানেজ করুন, নতুন কলিগদের ইনভাইট করুন, পার্মিশন সেট করুন এবং কাস্টম ফিল্ড কাস্টমাইজ করুন।',
      },
    ],
  },
];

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
        en: 'LocalStorage-backed Instant Demo Sandbox featuring Owner Md. Ziad Hossain, Managers Al Fahad Bin Onick & Md. Masudur Rahman, plus Member and Viewer personas.',
        bn: 'Owner হিসেবে Md. Ziad Hossain এবং ম্যানেজার হিসেবে Al Fahad Bin Onick ও Md. Masudur Rahman সহ সম্পূর্ণ ডেমো স্যান্ডবক্স।',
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
      en: 'Target users are B2B sales teams, revenue operations (RevOps), founders, and account managers. The 5 workspace roles are Owner (Md. Ziad Hossain in the demo), Admin, Managers (Al Fahad Bin Onick & Md. Masudur Rahman), Member, and Viewer—each with progressively scoped permissions enforced in both React UI and Firestore Security Rules.',
      bn: 'B2B সেলস টিম, রেভিনিউ অপারেশনস, ফাউন্ডার এবং অ্যাকাউন্ট ম্যানেজাররা এর মূল ব্যবহারকারী। এখানে ৫টি রোল আছে: Owner (Md. Ziad Hossain), Admin, Manager (Al Fahad Bin Onick ও Md. Masudur Rahman), Member এবং Viewer—যাদের ক্ষমতা ফ্রন্টএন্ড এবং Firestore Security Rules উভয় জায়গাতেই নিয়ন্ত্রিত।',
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
      bn: 'Google Gemini AI কীভাবে ইন্টিগ্রেশন করা হয়েছে এবং আউটপুট ফরম্যাট কীভাবে নিশ্চিত করা হয়?',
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
      en: 'parseCsv parses quoted CSV cells safely on the client, maps columns (name, email, phone, company, status), auto-links matching Companies, and persists contacts. Duplicate detection groups contacts sharing the same normalized email or phone, allowing users to review and merge records cleanly.',
      bn: 'parseCsv ক্লায়েন্টে নিরাপদে CSV পার্স করে, কলাম ম্যাপিং করে এবং কোম্পানি লিঙ্ক করে। ডুপ্লিকেট ডিটেকশন একই ইমেইল বা ফোন নম্বরযুক্ত কন্টাক্টগুলোকে চিহ্নিত করে মার্জ করার সুযোগ দেয়।',
    },
  },
  {
    id: 20,
    category: { en: 'Deployment & Operations', bn: 'ডিপ্লয়মেন্ট ও অপারেশন' },
    question: {
      en: 'How is Kestrel CRM deployed and maintained in production?',
      bn: 'প্রোডাকশনে Kestrel CRM কীভাবে ডিপ্লয় ও পরিচালিত হয়?',
    },
    answer: {
      en: 'The app is configured for Google Cloud Run / AI Studio hosting. npm run build bundles the React SPA into static assets, while node server.ts serves the Express backend, API routes, and static frontend middleware on port 3000 with zero external dependency leaks.',
      bn: 'অ্যাপটি Google Cloud Run / AI Studio হোস্টিংয়ের জন্য কনফিগার করা হয়েছে। npm run build দিয়ে ফ্রন্টএন্ড বিল্ড করা হয় এবং node server.ts দিয়ে Express ব্যাকএন্ড ও স্টাফিক ফাইল পরিবেশিত হয়।',
    },
  },
  {
    id: 21,
    category: { en: 'Deployment & Operations', bn: 'ডিপ্লয়মেন্ট ও অপারেশন' },
    question: {
      en: 'How do you test and verify code quality before final submission?',
      bn: 'চূড়ান্ত সাবমিশনের আগে কোডের মান কীভাবে যাচাই করা হয়?',
    },
    answer: {
      en: 'We run compile_applet and lint_applet (tsc --noEmit) in tandem to verify zero TypeScript compilation errors, missing imports, or incorrect hook orders across all 18 pages and components.',
      bn: 'আমরা compile_applet এবং lint_applet (tsc --noEmit) চালিয়ে নিশ্চিত করি যেন কোডে কোনো টাইপস্ক্রিপ্ট এরর বা মিসিং ইমপোর্ট না থাকে।',
    },
  },
  {
    id: 22,
    category: { en: 'Deployment & Operations', bn: 'ডিপ্লয়মেন্ট ও অপারেশন' },
    question: {
      en: 'What makes Kestrel CRM an exceptional enterprise-ready product?',
      bn: 'কী কারণে Kestrel CRM একটি অসাধারণ এন্টারপ্রাইজ-মানের প্রজেক্ট?',
    },
    answer: {
      en: 'It combines high-performance React SPA architecture with Firestore multi-tenancy, strict backend security rules, SSRF-guarded webhooks, server-verified JWT authentication, automated workflow triggers, Google Gemini AI integration, and a bilingual project guide that serves both technical and business stakeholders.',
      bn: 'এটি হাই-পারফরম্যান্স React SPA আর্কিটেকচার, Firestore মাল্টি-টেন্যান্ট, কঠোর সিকিউরিটি রুলস, SSRF-সুরক্ষিত ওয়েববুক, Gemini AI ইন্টিগ্রেশন এবং দুই ভাষার বিস্তারিত ডকুমেন্টেশনকে একসাথে যুক্ত করেছে।',
    },
  },
];
