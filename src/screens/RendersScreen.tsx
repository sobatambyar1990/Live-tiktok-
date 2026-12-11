import React from 'react';
import { Film, Play, Trash2, Download } from 'lucide-react';
import type { useBridgeController } from '../state/useBridgeController';

interface RendersScreenProps {
  ctrl: ReturnType<typeof useBridgeController>;
  onGoToStudio: () => void;
}

export const RendersScreen: React.FC<RendersScreenProps> = ({ ctrl, onGoToStudio }) => {
  const formatDate = (ts: number) =>
    new Intl.DateTimeFormat('id-ID', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(ts));

  if (ctrl.jobs.length === 0) {
    return (
      <div className="py-16 flex flex-col items-center justify-center text-center max-w-md mx-auto space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-cyan-500/15 text-cyan-500 flex items-center justify-center">
          <Film className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Belum Ada Hasil Render Video
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Kirim tugas Batch Render dari tab Studio untuk melihat riwayat pekerjaan, latensi GPU, dan memutar hasil video MP4 lip-sync.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToStudio}
          className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
        >
          Buka Studio
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Riwayat Render MuseTalk ({ctrl.jobs.length})
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Putar atau unduh video lip-sync yang dihasilkan oleh server GPU Anda
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">Avatar & Audio</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-4 text-right">Latensi</th>
                <th className="py-3 px-4">Waktu</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
              {ctrl.jobs.map((job) => (
                <tr
                  key={job.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {job.avatarLabel}
                    </div>
                    <div className="text-slate-500 dark:text-slate-400 truncate max-w-xs">
                      {job.audioLabel}
                    </div>
                    {job.errorMessage && (
                      <div className="text-rose-500 text-[11px] mt-0.5">{job.errorMessage}</div>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`font-medium ${
                        job.status === 'COMPLETED'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : job.status === 'FAILED'
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {job.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {job.fps} fps · shift {job.bboxShift} · batch {job.batchSize}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {job.latencyMs} ms
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatDate(job.createdAt)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      {job.videoUrl && (
                        <>
                          <button
                            type="button"
                            onClick={() => ctrl.setActivePlayerJob(job)}
                            className="p-1.5 rounded-lg bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/25 transition-colors"
                            title="Putar video"
                            aria-label="Putar video"
                          >
                            <Play className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={job.videoUrl}
                            download={`musetalk-${job.id}.mp4`}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                            title="Unduh MP4"
                            aria-label="Unduh MP4"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          ctrl.setJobs((prev) => prev.filter((j) => j.id !== job.id))
                        }
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                        title="Hapus"
                        aria-label="Hapus riwayat render"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
