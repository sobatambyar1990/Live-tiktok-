import React, { useRef } from 'react';
import {
  Mic,
  Square,
  Play,
  Pause,
  Upload,
  RefreshCw,
  Send,
  Radio,
  Film,
  FileAudio,
  MessageSquareText,
} from 'lucide-react';
import {
  BridgeStatusBar,
  InferenceParamsPanel,
  WaveformMeter,
} from '../components/StudioComponents';
import type { useBridgeController } from '../state/useBridgeController';
import type { AudioInputMode, StudioMode } from '../types/bridge';

const STUDIO_BACKDROP = '/src/assets/images/studio_stage_backdrop_1796790508364.jpg';
const DEFAULT_AVATAR = '/src/assets/images/studio_avatar_host_1796790508244.jpg';

interface StudioScreenProps {
  ctrl: ReturnType<typeof useBridgeController>;
  onOpenConfig: () => void;
  onOpenRenders: () => void;
}

export const StudioScreen: React.FC<StudioScreenProps> = ({
  ctrl,
  onOpenConfig,
  onOpenRenders,
}) => {
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    ctrl.setAvatarFile(file);
    ctrl.setSelectedRemoteAvatar(null);
    ctrl.setAvatarPreviewUrl(URL.createObjectURL(file));
    ctrl.setAvatarLabel(file.name);
  };

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    ctrl.setUploadedAudioFile(file);
    ctrl.setAudioInputMode('AUDIO_FILE');
    ctrl.setAudioLabel(`${file.name} (${(file.size / 1024).toFixed(1)} KB)`);
  };

  const formatDuration = (ms: number) => {
    const sec = Math.floor(ms / 1000);
    const rem = Math.floor((ms % 1000) / 100);
    return `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}.${rem}`;
  };

  return (
    <div className="space-y-5">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*,video/*"
        className="hidden"
        onChange={handleAvatarUpload}
      />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleAudioUpload}
      />

      <BridgeStatusBar
        health={ctrl.healthStatus}
        isChecking={ctrl.isCheckingHealth}
        baseUrl={ctrl.config.baseUrl}
        onCheckHealth={() => void ctrl.checkServerHealth()}
        onOpenConfig={onOpenConfig}
      />

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {(
            [
              { id: 'BATCH_RENDER', label: 'Batch Render (MP4)', icon: Film },
              { id: 'LIVE_WEBSOCKET', label: 'Live WebSocket (/ws/stream)', icon: Radio },
            ] as { id: StudioMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((m) => {
            const Icon = m.icon;
            const active = ctrl.studioMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => ctrl.setStudioMode(m.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-cyan-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenRenders}
          className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
        >
          Lihat Semua Hasil Render ({ctrl.jobs.length})
        </button>
      </div>

      {ctrl.studioBanner && (
        <div className="px-4 py-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-700 dark:text-emerald-300">
          {ctrl.studioBanner}
        </div>
      )}

      {ctrl.studioError && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-700 dark:text-rose-300">
          {ctrl.studioError}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Avatar Target + Live Frame Viewport */}
        <div className="xl:col-span-5 space-y-4">
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="relative aspect-[16/10] bg-slate-950">
              {ctrl.studioMode === 'LIVE_WEBSOCKET' && ctrl.latestLiveFrameUrl ? (
                <img
                  src={ctrl.latestLiveFrameUrl}
                  alt="Frame WebSocket MuseTalk langsung"
                  className="w-full h-full object-contain"
                />
              ) : (
                <>
                  <img
                    src={ctrl.avatarPreviewUrl || STUDIO_BACKDROP}
                    alt="Pratinjau avatar MuseTalk"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover opacity-85"
                  />
                  {!ctrl.avatarPreviewUrl && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
                      <img
                        src={DEFAULT_AVATAR}
                        alt="Avatar studio bawaan"
                        className="w-28 h-28 rounded-xl object-cover border border-white/20 shadow-xl"
                      />
                    </div>
                  )}
                </>
              )}
              <div className="absolute bottom-3 left-3 right-3 px-3 py-2 rounded-lg bg-slate-950/80 backdrop-blur-md border border-white/10 flex items-center justify-between text-xs text-slate-200">
                <span className="truncate font-medium">{ctrl.avatarLabel}</span>
                {ctrl.studioMode === 'LIVE_WEBSOCKET' && (
                  <span className="font-mono tabular-nums text-cyan-400 shrink-0 ml-2">
                    {ctrl.wsTelemetry.serverFps.toFixed(1)} fps · {ctrl.wsTelemetry.latencyMs} ms
                  </span>
                )}
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Sumber Wajah / Avatar
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => avatarInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Unggah Foto / Video
                  </button>
                  <button
                    type="button"
                    onClick={() => void ctrl.loadRemoteAvatars()}
                    disabled={ctrl.isLoadingAvatars}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${ctrl.isLoadingAvatars ? 'animate-spin' : ''}`} />
                    Muat Server Avatar
                  </button>
                </div>
              </div>

              {ctrl.remoteAvatars.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ctrl.remoteAvatars.map((av) => {
                    const selected = ctrl.selectedRemoteAvatar?.id === av.id;
                    return (
                      <button
                        key={av.id}
                        type="button"
                        onClick={() => {
                          ctrl.setSelectedRemoteAvatar(av);
                          ctrl.setAvatarFile(null);
                          ctrl.setAvatarPreviewUrl(av.thumbnailUrl || null);
                          ctrl.setAvatarLabel(av.name);
                        }}
                        className={`px-2.5 py-1 text-xs rounded-md border transition-colors ${
                          selected
                            ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-medium'
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {av.name}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Audio Driving Input + Inference Params + Execute */}
        <div className="xl:col-span-7 space-y-4">
          {ctrl.studioMode === 'BATCH_RENDER' ? (
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Sumber Audio Penggerak Bibir
                </h2>
                <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
                  {(
                    [
                      { id: 'MICROPHONE', label: 'Mikrofon WAV', icon: Mic },
                      { id: 'AUDIO_FILE', label: 'File Audio', icon: FileAudio },
                      { id: 'BRIDGE_TTS', label: 'Server TTS', icon: MessageSquareText },
                    ] as { id: AudioInputMode; label: string; icon: React.ComponentType<{ className?: string }> }[]
                  ).map((mode) => {
                    const Icon = mode.icon;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => ctrl.setAudioInputMode(mode.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          ctrl.audioInputMode === mode.id
                            ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-cyan-400 shadow-sm'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {ctrl.audioInputMode === 'MICROPHONE' && (
                <div className="space-y-3">
                  <WaveformMeter
                    level={ctrl.micRmsLevel}
                    active={ctrl.isRecordingWav}
                    label={
                      ctrl.isRecordingWav
                        ? `Merekam 16kHz WAV · ${formatDuration(ctrl.recordingDurationMs)}`
                        : ctrl.audioLabel
                    }
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    {!ctrl.isRecordingWav ? (
                      <button
                        type="button"
                        onClick={() => void ctrl.startWavRecording()}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        Mulai Rekam WAV
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={ctrl.stopWavRecording}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 transition-colors"
                      >
                        <Square className="w-3.5 h-3.5" />
                        Berhenti & Simpan WAV
                      </button>
                    )}

                    {ctrl.recordedWavBlob && (
                      <button
                        type="button"
                        onClick={ctrl.playRecordedPreview}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                      >
                        {ctrl.isPlayingPreview ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                        {ctrl.isPlayingPreview ? 'Hentikan' : 'Putar Pratinjau'}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {ctrl.audioInputMode === 'AUDIO_FILE' && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-dashed border-slate-300 dark:border-slate-700">
                  <div className="text-xs text-slate-600 dark:text-slate-400">
                    {ctrl.uploadedAudioFile ? ctrl.audioLabel : 'Pilih file WAV / MP3 / M4A dari PC Windows Anda'}
                  </div>
                  <button
                    type="button"
                    onClick={() => audioInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Pilih File Audio
                  </button>
                </div>
              )}

              {ctrl.audioInputMode === 'BRIDGE_TTS' && (
                <textarea
                  rows={3}
                  value={ctrl.ttsStudioText}
                  onChange={(e) => ctrl.setTtsStudioText(e.target.value)}
                  placeholder="Masukkan teks untuk disintesis langsung oleh modul TTS di server MuseTalk..."
                  className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              )}

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Parameter Inferensi MuseTalk
                </h3>
                <InferenceParamsPanel
                  params={ctrl.inferenceParams}
                  onChange={ctrl.setInferenceParams}
                />
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => void ctrl.submitBatchRender()}
                  disabled={ctrl.isSynthesizingJob}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors disabled:opacity-50"
                >
                  <Film className="w-4 h-4" />
                  {ctrl.isSynthesizingJob ? 'Mengirim & Memproses...' : 'Mulai Batch Render Lip-Sync'}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Streaming WebSocket Real-Time
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ctrl.wsTelemetry.statusMessage} · Frames: {ctrl.wsTelemetry.framesReceived} · Sent:{' '}
                    {(ctrl.wsTelemetry.bytesSent / 1024).toFixed(1)} KB
                  </p>
                </div>
                {ctrl.wsTelemetry.state === 'CONNECTED' ? (
                  <button
                    type="button"
                    onClick={ctrl.disconnectMuseWs}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors"
                  >
                    Putuskan Stream
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={ctrl.connectMuseWs}
                    className="px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors"
                  >
                    Hubungkan WebSocket
                  </button>
                )}
              </div>

              {ctrl.wsTelemetry.errorMessage && (
                <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
                  {ctrl.wsTelemetry.errorMessage}
                </div>
              )}

              <WaveformMeter
                level={ctrl.micRmsLevel}
                active={ctrl.isStreamingMic}
                label="Streaming Mikrofon PCM 16kHz ke WebSocket"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void ctrl.toggleLiveMicStream()}
                  disabled={ctrl.wsTelemetry.state !== 'CONNECTED'}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors disabled:opacity-40 ${
                    ctrl.isStreamingMic
                      ? 'bg-rose-600 text-white'
                      : 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  {ctrl.isStreamingMic ? 'Hentikan Mic Stream' : 'Aktifkan Mic Stream'}
                </button>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Kirim TTS Prompt ke Stream WebSocket
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ctrl.wsTtsPrompt}
                    onChange={(e) => ctrl.setWsTtsPrompt(e.target.value)}
                    placeholder="Ketik kalimat untuk langsung di-render via WebSocket..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100"
                  />
                  <button
                    type="button"
                    onClick={ctrl.sendWsTtsPrompt}
                    disabled={ctrl.wsTelemetry.state !== 'CONNECTED' || !ctrl.wsTtsPrompt.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 disabled:opacity-40"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Kirim
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
