import React, { useMemo, useState } from 'react';
import { Copy, Trash2, Terminal } from 'lucide-react';
import type { useBridgeController } from '../state/useBridgeController';
import type { BridgeLogEntity } from '../types/bridge';

interface LogsScreenProps {
  ctrl: ReturnType<typeof useBridgeController>;
}

export const LogsScreen: React.FC<LogsScreenProps> = ({ ctrl }) => {
  const [filter, setFilter] = useState<'ALL' | BridgeLogEntity['level']>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filtered = useMemo(
    () => (filter === 'ALL' ? ctrl.logs : ctrl.logs.filter((l) => l.level === filter)),
    [ctrl.logs, filter]
  );

  const formatTime = (ts: number) =>
    new Intl.DateTimeFormat('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3,
    }).format(new Date(ts));

  const copyDetail = (log: BridgeLogEntity) => {
    void navigator.clipboard.writeText(
      `[${log.level}] ${log.endpoint} - ${log.summary}\n${log.detail}`
    );
    setCopiedId(log.id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Log Telemetri Bridge ({ctrl.logs.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Catatan koneksi HTTP, WebSocket, dan balasan Gemini AI secara kronologis
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            {(['ALL', 'HTTP', 'WS', 'AI', 'ERROR'] as const).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setFilter(lvl)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                  filter === lvl
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          {ctrl.logs.length > 0 && (
            <button
              type="button"
              onClick={ctrl.clearLogs}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:text-rose-500 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Bersihkan
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="py-16 text-center space-y-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <Terminal className="w-6 h-6 text-slate-400 mx-auto" />
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Belum ada catatan log untuk filter ini.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((log) => (
            <div
              key={log.id}
              className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`font-mono font-semibold ${
                      log.level === 'ERROR'
                        ? 'text-rose-500'
                        : log.level === 'WS'
                        ? 'text-violet-500'
                        : log.level === 'AI'
                        ? 'text-emerald-500'
                        : 'text-cyan-500'
                    }`}
                  >
                    {log.level}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatTime(log.timestamp)}
                  </span>
                  <span aria-hidden="true" className="text-slate-400">·</span>
                  <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
                    {log.endpoint}
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
                  {log.summary}
                </div>
                {log.detail && (
                  <pre className="text-[11px] font-mono text-slate-500 dark:text-slate-400 whitespace-pre-wrap break-all">
                    {log.detail}
                  </pre>
                )}
              </div>

              <button
                type="button"
                onClick={() => copyDetail(log)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                title="Salin log"
                aria-label="Salin detail log"
              >
                {copiedId === log.id ? (
                  <span className="text-[11px] font-medium text-emerald-500 px-1">Tersalin</span>
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
