import React from 'react';
import { X, Download, Activity, Cpu } from 'lucide-react';
import type { BridgeJobEntity, HealthStatus, InferenceParams } from '../types/bridge';

interface WaveformMeterProps {
  level: number;
  active: boolean;
  label?: string;
}

export const WaveformMeter: React.FC<WaveformMeterProps> = ({ level, active, label }) => {
  const bars = 24;
  return (
    <div className="space-y-1.5">
      {label && (
        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>{label}</span>
          <span className="font-mono tabular-nums">{Math.round(level * 100)}%</span>
        </div>
      )}
      <div
        className="flex items-end gap-1 h-9 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800"
        aria-label="Audio input waveform"
      >
        {Array.from({ length: bars }).map((_, idx) => {
          const factor = Math.sin((idx / bars) * Math.PI);
          const heightPct = active
            ? Math.max(12, Math.min(100, Math.round((0.18 + level * factor * 1.15) * 100)))
            : 12;
          return (
            <div
              key={idx}
              className={`flex-1 rounded-sm transition-all duration-75 ${
                active
                  ? heightPct > 75
                    ? 'bg-rose-500'
                    : 'bg-cyan-500'
                  : 'bg-slate-300 dark:bg-slate-700'
              }`}
              style={{ height: `${heightPct}%` }}
            />
          );
        })}
      </div>
    </div>
  );
};

interface BridgeStatusBarProps {
  health: HealthStatus | null;
  isChecking: boolean;
  baseUrl: string;
  onCheckHealth: () => void;
  onOpenConfig: () => void;
}

export const BridgeStatusBar: React.FC<BridgeStatusBarProps> = ({
  health,
  isChecking,
  baseUrl,
  onCheckHealth,
  onOpenConfig,
}) => {
  const isOnline = Boolean(health?.reachable);
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-3 min-w-0">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
            isOnline
              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
          }`}
        >
          {isOnline ? <Cpu className="w-4 h-4" /> : <Activity className="w-4 h-4" />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
            <span>{isOnline ? 'Server MuseTalk Terhubung' : 'Server MuseTalk Belum Terhubung'}</span>
            <span aria-hidden="true" className="text-slate-400">·</span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 truncate">
              {baseUrl}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            <span>Status: {health ? health.status : 'Belum dicek'}</span>
            {health?.gpuName && (
              <>
                <span aria-hidden="true">·</span>
                <span>{health.gpuName}</span>
              </>
            )}
            {health?.vramUsedMb !== undefined && health?.vramTotalMb !== undefined && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">
                  VRAM {health.vramUsedMb}/{health.vramTotalMb} MB
                </span>
              </>
            )}
            {health?.latencyMs ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{health.latencyMs} ms</span>
              </>
            ) : null}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onCheckHealth}
          disabled={isChecking}
          className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
        >
          {isChecking ? 'Memeriksa...' : 'Uji Koneksi'}
        </button>
        <button
          type="button"
          onClick={onOpenConfig}
          className="px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
        >
          Atur Server
        </button>
      </div>
    </div>
  );
};

interface InferenceParamsPanelProps {
  params: InferenceParams;
  onChange: (next: InferenceParams) => void;
}

export const InferenceParamsPanel: React.FC<InferenceParamsPanelProps> = ({ params, onChange }) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <label className="block space-y-1.5">
        <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>Target FPS</span>
          <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">{params.fps} fps</span>
        </div>
        <input
          type="range"
          min={10}
          max={60}
          step={1}
          value={params.fps}
          onChange={(e) => onChange({ ...params, fps: Number(e.target.value) })}
          className="w-full accent-cyan-500"
        />
      </label>

      <label className="block space-y-1.5">
        <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>BBox Shift</span>
          <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">{params.bboxShift} px</span>
        </div>
        <input
          type="range"
          min={-25}
          max={25}
          step={1}
          value={params.bboxShift}
          onChange={(e) => onChange({ ...params, bboxShift: Number(e.target.value) })}
          className="w-full accent-cyan-500"
        />
      </label>

      <label className="block space-y-1.5">
        <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>Batch Size</span>
          <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">{params.batchSize}</span>
        </div>
        <input
          type="range"
          min={1}
          max={32}
          step={1}
          value={params.batchSize}
          onChange={(e) => onChange({ ...params, batchSize: Number(e.target.value) })}
          className="w-full accent-cyan-500"
        />
      </label>

      <label className="block space-y-1.5">
        <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
          <span>Extra Margin</span>
          <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">{params.extraMargin} px</span>
        </div>
        <input
          type="range"
          min={0}
          max={40}
          step={1}
          value={params.extraMargin}
          onChange={(e) => onChange({ ...params, extraMargin: Number(e.target.value) })}
          className="w-full accent-cyan-500"
        />
      </label>

      <div className="space-y-1.5 sm:col-span-2">
        <span className="block text-xs text-slate-600 dark:text-slate-400">Face Parsing Mode</span>
        <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
          {(['jaw', 'raw'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onChange({ ...params, parsingMode: mode })}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                params.parsingMode === mode
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-cyan-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {mode === 'jaw' ? 'Jaw Blending (Halus)' : 'Raw Mask'}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

interface VideoPlayerModalProps {
  job: BridgeJobEntity | null;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({ job, onClose }) => {
  if (!job) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pemutar Hasil Render MuseTalk"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
              {job.avatarLabel}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {job.audioLabel} · {job.fps} fps · {job.latencyMs} ms
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {job.videoUrl && (
              <a
                href={job.videoUrl}
                download={`musetalk-${job.id}.mp4`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh MP4
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              aria-label="Tutup pemutar"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="bg-slate-950 aspect-video flex items-center justify-center">
          {job.videoUrl ? (
            <video
              src={job.videoUrl}
              controls
              autoPlay
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="text-center px-6 py-12 text-slate-400 text-sm">
              File video tidak tersedia untuk diputar langsung. Periksa path hasil render di server MuseTalk Anda.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
