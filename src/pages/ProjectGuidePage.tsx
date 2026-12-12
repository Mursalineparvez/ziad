import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Download,
  FileText,
  Printer,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Button, Input } from '@/src/components/ui/primitives';
import { useAuth } from '@/src/contexts/AuthContext';
import {
  CORE_MODULES,
  PAGES_MANUAL,
  PROJECT_META,
  RBAC_ROLES,
  ROADMAP_PHASES,
  TECH_STACK,
  VIVA_QA,
} from '@/src/data/projectGuideData';

type LangMode = 'both' | 'en' | 'bn';

export function ProjectGuidePage() {
  const { user } = useAuth();
  const [lang, setLang] = useState<LangMode>('both');
  const [query, setQuery] = useState('');

  const filteredQa = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return VIVA_QA;
    return VIVA_QA.filter(
      (item) =>
        item.question.en.toLowerCase().includes(q) ||
        item.question.bn.toLowerCase().includes(q) ||
        item.answer.en.toLowerCase().includes(q) ||
        item.answer.bn.toLowerCase().includes(q) ||
        item.category.en.toLowerCase().includes(q) ||
        item.category.bn.toLowerCase().includes(q)
    );
  }, [query]);

  const showEn = lang === 'both' || lang === 'en';
  const showBn = lang === 'both' || lang === 'bn';

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Action Bar */}
      <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={user ? '/dashboard' : '/login'}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {user ? 'Back to Workspace' : 'Back to Sign In'}
            </Link>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-sm font-semibold flex items-center gap-1.5">
              <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Kestrel CRM Guide &amp; Page Manual
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
              {(
                [
                  ['both', 'EN + বাংলা'],
                  ['en', 'English'],
                  ['bn', 'বাংলা'],
                ] as [LangMode, string][]
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLang(id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer transition-colors ${
                    lang === id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </Button>

            <Button
              size="sm"
              onClick={async () => {
                try {
                  const res = await fetch('/Kestrel-CRM-Viva-Roadmap-EN-BN.pdf');
                  if (!res.ok) throw new Error('Download failed');
                  const blob = await res.blob();
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = 'Kestrel-CRM-Viva-Roadmap-EN-BN.pdf';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                  URL.revokeObjectURL(url);
                } catch {
                  const a = document.createElement('a');
                  a.href = '/Kestrel-CRM-Viva-Roadmap-EN-BN.pdf';
                  a.download = 'Kestrel-CRM-Viva-Roadmap-EN-BN.pdf';
                  document.body.appendChild(a);
                  a.click();
                  document.body.removeChild(a);
                }
              }}
            >
              <Download className="w-3.5 h-3.5" />
              Download PDF
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-10">
        {/* Hero Cover Card */}
        <section className="bg-gradient-to-br from-indigo-50 via-sky-50 to-emerald-50 dark:from-indigo-950/40 dark:via-slate-900 dark:to-emerald-950/25 border border-indigo-200/80 dark:border-slate-800 rounded-2xl p-6 sm:p-8 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
              <Sparkles className="w-3.5 h-3.5" />
              Complete Project Manual · Page-by-Page Walkthrough · 22 Viva Q&amp;A
            </span>
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Founder &amp; Owner: <strong className="text-slate-900 dark:text-slate-100">{PROJECT_META.ownerName}</strong>
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {PROJECT_META.appName} — {PROJECT_META.subtitle.en}
          </h1>
          {showBn && (
            <h2 className="text-lg sm:text-xl font-semibold text-emerald-700 dark:text-emerald-400">
              {PROJECT_META.subtitle.bn}
            </h2>
          )}

          {showEn && <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{PROJECT_META.overview.en}</p>}
          {showBn && (
            <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed bg-white/70 dark:bg-slate-950/40 border border-indigo-100 dark:border-slate-800 rounded-xl p-4">
              {PROJECT_META.overview.bn}
            </p>
          )}
        </section>

        {/* SECTION 1: SYSTEM ARCHITECTURE */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            1. System Architecture &amp; Tech Stack {showBn && '· সিস্টেম আর্কিটেকচার ও প্রযুক্তি'}
          </h2>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500">
                  <tr>
                    <th className="text-left font-semibold px-4 py-3">Layer / স্তব</th>
                    <th className="text-left font-semibold px-4 py-3">Technologies / প্রযুক্তি</th>
                    <th className="text-left font-semibold px-4 py-3">Purpose / উদ্দেশ্য</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {TECH_STACK.map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-3 font-medium">
                        {showEn && <div>{row.layer.en}</div>}
                        {showBn && <div className="text-xs text-emerald-700 dark:text-emerald-400">{row.layer.bn}</div>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-indigo-700 dark:text-indigo-300">{row.stack}</td>
                      <td className="px-4 py-3 text-xs space-y-1">
                        {showEn && <div className="text-slate-600 dark:text-slate-300">{row.purpose.en}</div>}
                        {showBn && <div className="text-slate-800 dark:text-slate-200">{row.purpose.bn}</div>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* SECTION 2: RBAC */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            2. Role-Based Access Control (RBAC) {showBn && '· রোল-বেজড অ্যাক্সেস কন্ট্রোল ও অনুমতি'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {RBAC_ROLES.map((r) => (
              <div
                key={r.role}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-indigo-700 dark:text-indigo-300">{r.role}</span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-medium">
                    {r.role} Role
                  </span>
                </div>
                {showEn && <div className="text-xs font-semibold text-slate-800 dark:text-slate-200">{r.label.en}</div>}
                {showBn && <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{r.label.bn}</div>}
                {showEn && <p className="text-xs text-slate-600 dark:text-slate-300">{r.permissions.en}</p>}
                {showBn && <p className="text-xs text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950/40 p-2 rounded">{r.permissions.bn}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 3: CORE MODULES */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            3. Core Application Modules &amp; Navigation {showBn && '· অ্যাপ্লিকেশনের মূল মডিউলসমূহ ও নেভিগেশন'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {CORE_MODULES.map((m) => (
              <div
                key={m.route}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 shadow-sm"
              >
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {showEn ? m.name.en : m.name.bn}
                </div>
                {showBn && showEn && (
                  <div className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{m.name.bn}</div>
                )}
                <div className="text-[11px] font-mono bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-indigo-600 dark:text-indigo-400 inline-block">
                  {m.route}
                </div>
                {showEn && <p className="text-xs text-slate-600 dark:text-slate-300">{m.summary.en}</p>}
                {showBn && <p className="text-xs text-slate-800 dark:text-slate-200">{m.summary.bn}</p>}
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: PAGE BY PAGE MANUAL (UI & USAGE) */}
        <section className="space-y-6">
          <div className="border-b border-slate-200 dark:border-slate-800 pb-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-600" />
              4. Page-by-Page &amp; Sub-Page Visual Manual (UI, Features &amp; How-To) {showBn && '· পৃষ্ঠাভিত্তিক বিস্তারিত ম্যানুয়াল (ইউআই, ফিচার ও ব্যবহার)'}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Every page and sub-page of Kestrel CRM explained with visual UI layouts, features, and step-by-step usage instructions.
            </p>
          </div>

          <div className="space-y-6">
            {PAGES_MANUAL.map((page, index) => (
              <div
                key={index}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <h3 className="text-base font-bold text-indigo-700 dark:text-indigo-300">
                    {showEn ? page.pageName.en : page.pageName.bn}
                  </h3>
                  <span className="text-xs font-mono px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 rounded-lg">
                    Route: {page.route}
                  </span>
                </div>

                {/* UI Mockup Layout Description */}
                <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                    Visual UI Layout &amp; Components {showBn && '· পৃষ্ঠার দৃশ্যমান গঠন ও ইউআই'}
                  </div>
                  {showEn && <p className="text-xs text-slate-700 dark:text-slate-300">{page.uiMockupDesc.en}</p>}
                  {showBn && <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">{page.uiMockupDesc.bn}</p>}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Features */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Key Features {showBn && '· মূল বৈশিষ্ট্যসমূহ'}
                    </h4>
                    <ul className="space-y-1.5">
                      {page.features.map((feat, fIdx) => (
                        <li key={fIdx} className="text-xs pl-3 border-l-2 border-emerald-500 space-y-0.5">
                          {showEn && <div className="text-slate-700 dark:text-slate-300">{feat.en}</div>}
                          {showBn && <div className="text-slate-900 dark:text-slate-100 font-medium">{feat.bn}</div>}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* How To Use */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      How to Use / Operate {showBn && '· এটি যেভাবে ব্যবহার করতে হয়'}
                    </h4>
                    <ul className="space-y-1.5">
                      {page.howToUse.map((step, sIdx) => (
                        <li key={sIdx} className="text-xs pl-3 border-l-2 border-indigo-500 space-y-0.5">
                          {showEn && <div className="text-slate-700 dark:text-slate-300">{step.en}</div>}
                          {showBn && <div className="text-slate-900 dark:text-slate-100 font-medium">{step.bn}</div>}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 5: ROADMAP */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            5. Development Roadmap {showBn && '· ডেভেলপমেন্ট রোডম্যাপ'}
          </h2>
          <div className="space-y-3">
            {ROADMAP_PHASES.map((phase) => (
              <div
                key={phase.phase}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      {phase.phase} · {phase.timeline}
                    </span>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {showEn ? phase.title.en : phase.title.bn}
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                      phase.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                    }`}
                  >
                    {phase.status}
                  </span>
                </div>
                <ul className="space-y-2 text-xs">
                  {phase.items.map((item, idx) => (
                    <li key={idx} className="pl-3 border-l-2 border-indigo-200 dark:border-indigo-900 space-y-0.5">
                      {showEn && <div className="text-slate-700 dark:text-slate-300">{item.en}</div>}
                      {showBn && <div className="text-slate-900 dark:text-slate-100">{item.bn}</div>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 6: VIVA QA */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              6. Viva Voce Questions &amp; Answers ({filteredQa.length}) {showBn && '· ২২টি ভাইভা প্রশ্নোত্তর'}
            </h2>
            <div className="relative w-full sm:w-80 print:hidden">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search viva questions (EN or বাংলা)..."
                className="pl-8 h-9 text-xs"
              />
            </div>
          </div>

          <div className="space-y-4">
            {filteredQa.map((item) => (
              <article
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-2.5 shadow-sm"
              >
                <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  Q{item.id} · {showEn ? item.category.en : item.category.bn}
                </div>
                {showEn && (
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.id}. {item.question.en}
                  </h3>
                )}
                {showBn && (
                  <h4 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                    প্রশ্ন {item.id}: {item.question.bn}
                  </h4>
                )}
                {showEn && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    <strong className="text-slate-800 dark:text-slate-200">Answer: </strong>
                    {item.answer.en}
                  </p>
                )}
                {showBn && (
                  <p className="text-xs sm:text-sm text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800 rounded-lg p-3 leading-relaxed">
                    <strong>উত্তর: </strong>
                    {item.answer.bn}
                  </p>
                )}
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
