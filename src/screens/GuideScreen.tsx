import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Copy, Download } from 'lucide-react';
import { GUIDE_STEPS, type GuideCategory } from '../data/guideData';

const CATEGORIES: { id: GuideCategory; label: string }[] = [
  { id: 'ALL', label: 'Semua' },
  { id: 'QUICK_START', label: 'Mulai Cepat' },
  { id: 'AVATAR_VOICE', label: 'Avatar & Suara' },
  { id: 'TIKTOK_LIVE', label: 'Live TikTok' },
  { id: 'PC_GPU', label: 'MuseTalk GPU' },
  { id: 'WINDOWS_EXE', label: 'Installer .exe' },
  { id: 'TROUBLESHOOT', label: 'Solusi Masalah' },
];

export const GuideScreen: React.FC = () => {
  const [category, setCategory] = useState<GuideCategory>('ALL');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ '01': true, '06': true });
  const [copiedNum, setCopiedNum] = useState<string | null>(null);

  const visibleSteps = useMemo(
    () =>
      category === 'ALL'
        ? GUIDE_STEPS
        : GUIDE_STEPS.filter((step) => step.category === category),
    [category]
  );

  const copyCode = (num: string, snippet: string) => {
    void navigator.clipboard.writeText(snippet);
    setCopiedNum(num);
    setTimeout(() => setCopiedNum(null), 1800);
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Panduan Penggunaan MuseTalk Bridge for Windows
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Langkah lengkap menjalankan Live Host AI, OBS Window Capture, TikTok Relay, hingga build installer `.exe`
          </p>
        </div>

        <a
          href="/api/windows/download-kit"
          download="musetalk-bridge-windows-kit.zip"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Unduh Paket Windows (.zip)
        </a>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCategory(c.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              category === c.id
                ? 'bg-slate-900 dark:bg-cyan-500 border-slate-900 dark:border-cyan-500 text-white dark:text-slate-950'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Steps */}
      <div className="space-y-3">
        {visibleSteps.map((step) => {
          const isOpen = Boolean(expanded[step.number]);
          return (
            <div
              key={step.number}
              className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden"
            >
              <button
                type="button"
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [step.number]: !prev[step.number] }))
                }
                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-0.5">
                  <div className="text-xs font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                    {step.number}. {step.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{step.subtitle}</div>
                </div>
                {isOpen ? (
                  <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <ol className="space-y-2">
                    {step.bullets.map((bullet, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
                      >
                        <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400 shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ol>

                  {step.codeSnippet && (
                    <div className="rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 overflow-hidden">
                      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {step.codeLabel || 'Kode'}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyCode(step.number, step.codeSnippet!)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                        >
                          <Copy className="w-3 h-3" />
                          {copiedNum === step.number ? 'Tersalin' : 'Salin'}
                        </button>
                      </div>
                      <pre className="p-3 text-[11px] font-mono text-slate-700 dark:text-slate-300 overflow-x-auto leading-relaxed">
                        {step.codeSnippet}
                      </pre>
                    </div>
                  )}

                  {step.tip && (
                    <div className="px-3.5 py-2.5 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-xs text-slate-700 dark:text-slate-200">
                      Tips: {step.tip}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
