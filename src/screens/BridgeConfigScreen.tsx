import React, { useEffect, useState } from 'react';
import {
  Save,
  Eye,
  EyeOff,
  BookOpen,
  Download,
  ChevronDown,
  ChevronUp,
  Monitor,
  Sun,
  Moon,
} from 'lucide-react';
import type { useBridgeController } from '../state/useBridgeController';
import type { BridgeConfig } from '../types/bridge';

interface BridgeConfigScreenProps {
  ctrl: ReturnType<typeof useBridgeController>;
  onOpenGuide: () => void;
}

export const BridgeConfigScreen: React.FC<BridgeConfigScreenProps> = ({
  ctrl,
  onOpenGuide,
}) => {
  const [draft, setDraft] = useState<BridgeConfig>(ctrl.config);
  const [showToken, setShowToken] = useState(false);
  const [showContract, setShowContract] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setDraft(ctrl.config);
  }, [ctrl.config]);

  const handleSaveAndTest = () => {
    ctrl.setConfig(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
    void ctrl.checkServerHealth(draft);
  };

  return (
    <div className="max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Konfigurasi Server Bridge & Aplikasi Windows
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Atur endpoint server GPU MuseTalk, preset jaringan Windows, dan tema aplikasi desktop
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenGuide}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <BookOpen className="w-3.5 h-3.5" />
          Buka Panduan
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setDraft((d) => ({ ...d, baseUrl: 'http://127.0.0.1:8000' }))}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-colors"
        >
          Windows Lokal (127.0.0.1:8000)
        </button>
        <button
          type="button"
          onClick={() => setDraft((d) => ({ ...d, baseUrl: 'http://192.168.1.100:8000' }))}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-colors"
        >
          LAN GPU Server (192.168.1.100:8000)
        </button>
        <button
          type="button"
          onClick={() => setDraft((d) => ({ ...d, baseUrl: 'https://musetalk.example.com' }))}
          className="px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-cyan-500 transition-colors"
        >
          HTTPS Tunnel
        </button>
      </div>

      {/* Server Endpoints Form */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Bridge Base URL
          </label>
          <input
            type="text"
            value={draft.baseUrl}
            onChange={(e) => setDraft((d) => ({ ...d, baseUrl: e.target.value }))}
            placeholder="http://127.0.0.1:8000"
            className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Health Path
            </label>
            <input
              type="text"
              value={draft.healthPath}
              onChange={(e) => setDraft((d) => ({ ...d, healthPath: e.target.value }))}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Avatars Path
            </label>
            <input
              type="text"
              value={draft.avatarsPath}
              onChange={(e) => setDraft((d) => ({ ...d, avatarsPath: e.target.value }))}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Batch Synthesize Endpoint (POST Multipart)
          </label>
          <input
            type="text"
            value={draft.synthesizePath}
            onChange={(e) => setDraft((d) => ({ ...d, synthesizePath: e.target.value }))}
            className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Job Poll Template
            </label>
            <input
              type="text"
              value={draft.jobStatusPath}
              onChange={(e) => setDraft((d) => ({ ...d, jobStatusPath: e.target.value }))}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              WebSocket Path
            </label>
            <input
              type="text"
              value={draft.wsPath}
              onChange={(e) => setDraft((d) => ({ ...d, wsPath: e.target.value }))}
              className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Bearer Token (Opsional)
          </label>
          <div className="relative">
            <input
              type={showToken ? 'text' : 'password'}
              value={draft.authToken}
              onChange={(e) => setDraft((d) => ({ ...d, authToken: e.target.value }))}
              className="w-full pr-10 px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={() => setShowToken((s) => !s)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              aria-label={showToken ? 'Sembunyikan token' : 'Tampilkan token'}
            >
              {showToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                const next = !ctrl.config.darkThemeEnabled;
                ctrl.setConfig((c) => ({ ...c, darkThemeEnabled: next }));
              }}
              className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              {ctrl.config.darkThemeEnabled ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-cyan-400" />
                  Tema Studio Gelap
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  Tema Siang Terang
                </>
              )}
            </button>
            {savedNotice && (
              <span className="text-xs text-emerald-500 font-medium">Konfigurasi tersimpan</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void ctrl.checkServerHealth(draft)}
              disabled={ctrl.isCheckingHealth}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
            >
              {ctrl.isCheckingHealth ? 'Menguji...' : 'Uji Koneksi'}
            </button>
            <button
              type="button"
              onClick={handleSaveAndTest}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              Simpan & Uji
            </button>
          </div>
        </div>
      </div>

      {/* Windows Desktop .exe & Relay Kit Card */}
      <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/15 text-cyan-500 flex items-center justify-center shrink-0">
            <Monitor className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Paket Installer Windows (.exe) & TikTok Relay
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xl">
              Unduh file Electron (`main.cjs`, `electron-builder.yml`), script `build-windows.bat`, dan `start-tiktok-relay.bat` untuk mengemas aplikasi ini menjadi installer Windows `.exe` di PC Anda.
            </p>
          </div>
        </div>
        <a
          href="/api/windows/download-kit"
          download="musetalk-bridge-windows-kit.zip"
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Unduh Paket Windows (.zip)
        </a>
      </div>

      {/* API Contract Reference */}
      <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowContract((s) => !s)}
          className="w-full px-5 py-3.5 flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
        >
          <span>Kontrak API Server MuseTalk Bridge</span>
          {showContract ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </button>
        {showContract && (
          <pre className="p-4 pt-0 text-[11px] font-mono text-slate-600 dark:text-slate-400 overflow-x-auto leading-relaxed">
{`GET  /health              -> { "status": "ok", "model": "musetalk-v1.5", "gpu": "RTX 4090", "vram_used_mb": 4200, "vram_total_mb": 24576 }
GET  /api/v1/avatars      -> [{ "id": "host_1", "name": "Studio Host", "defaultFps": 25 }]
POST /api/v1/synthesize   -> Multipart (avatar, audio | tts_text, fps, bbox_shift, batch_size, extra_margin, parsing_mode)
WS   /ws/stream           -> Binary 16kHz Int16 PCM chunks -> Binary JPEG frames / JSON { "frame_base64": "..." }`}
          </pre>
        )}
      </div>
    </div>
  );
};
