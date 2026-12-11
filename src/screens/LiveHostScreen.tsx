import React, { useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Volume2,
  Square,
  Send,
  Upload,
  Sparkles,
  Radio,
  Gift,
  MessageSquare,
  UserPlus,
  Trash2,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Play,
  Mic,
  Bot,
} from 'lucide-react';
import { AnimatedVirtualHostCanvas } from '../components/AnimatedVirtualHostCanvas';
import { AVATAR_BEHAVIORS, VIRTUAL_AVATARS } from '../data/avatarCatalog';
import { HOST_MODE_PRESETS, findHostModePreset } from '../data/personaPresets';
import { GEMINI_VOICES, VOICE_STYLE_PRESETS, findGeminiVoice } from '../data/voiceCatalog';
import type { useBridgeController } from '../state/useBridgeController';
import type { AvatarCategory, AvatarRenderMode, StageBackdropMode, VoiceGender } from '../types/bridge';

const DEFAULT_PHOTO_HOST = '/src/assets/images/studio_avatar_host_1796790508244.jpg';

interface LiveHostScreenProps {
  ctrl: ReturnType<typeof useBridgeController>;
  isCleanStage: boolean;
  onToggleCleanStage: () => void;
}

export const LiveHostScreen: React.FC<LiveHostScreenProps> = ({
  ctrl,
  isCleanStage,
  onToggleCleanStage,
}) => {
  const [viewerName, setViewerName] = useState('Kamu');
  const [commentText, setCommentText] = useState('');
  const [directSpeakText, setDirectSpeakText] = useState('');
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [showRelayPanel, setShowRelayPanel] = useState(false);
  const [showAutoPilotSettings, setShowAutoPilotSettings] = useState(false);
  const [showVoicePicker, setShowVoicePicker] = useState(false);
  const [voiceGenderFilter, setVoiceGenderFilter] = useState<VoiceGender>('ALL');
  const [avatarCategoryFilter, setAvatarCategoryFilter] = useState<AvatarCategory>('ALL');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const activeMode = useMemo(
    () => findHostModePreset(ctrl.config.hostModePreset),
    [ctrl.config.hostModePreset]
  );

  const activeAvatar = useMemo(
    () => VIRTUAL_AVATARS.find((a) => a.id === ctrl.selectedAvatarStyle) || VIRTUAL_AVATARS[0],
    [ctrl.selectedAvatarStyle]
  );

  const filteredAvatars = useMemo(
    () =>
      avatarCategoryFilter === 'ALL'
        ? VIRTUAL_AVATARS
        : VIRTUAL_AVATARS.filter((a) => a.category === avatarCategoryFilter),
    [avatarCategoryFilter]
  );

  const activeVoice = useMemo(
    () => findGeminiVoice(ctrl.config.geminiVoiceId),
    [ctrl.config.geminiVoiceId]
  );

  const filteredVoices = useMemo(
    () =>
      voiceGenderFilter === 'ALL'
        ? GEMINI_VOICES
        : GEMINI_VOICES.filter((v) => v.gender === voiceGenderFilter),
    [voiceGenderFilter]
  );

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    ctrl.setCustomHostPhotoUrl(url);
    ctrl.setUseAnimatedAvatar(false);
  };

  const handleSendManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    const type = ctrl.config.hostModePreset === 'LIVE_SELLING' ? 'COMMENT' : 'CHAT';
    ctrl.sendManualHostComment(viewerName, commentText, type);
    setCommentText('');
  };

  const handleDirectSpeak = (e: React.FormEvent) => {
    e.preventDefault();
    if (!directSpeakText.trim()) return;
    ctrl.enqueueSpeech(directSpeakText);
    setDirectSpeakText('');
  };

  const stageBackdrop = ctrl.config.stageBackdropMode || 'STUDIO';
  const isChromaCleanCapture = isCleanStage && stageBackdrop !== 'STUDIO';

  const renderStage = (fullscreenMode: boolean) => (
    <div
      className={`relative overflow-hidden border border-slate-200 dark:border-slate-800 ${
        stageBackdrop === 'GREEN_SCREEN'
          ? 'bg-[#00FF00]'
          : stageBackdrop === 'BLUE_SCREEN'
          ? 'bg-[#0000FF]'
          : 'bg-slate-950'
      } ${fullscreenMode ? 'w-full h-full rounded-none border-0' : 'rounded-xl aspect-[16/10]'}`}
    >
      {ctrl.avatarRenderMode !== 'PHOTO' ? (
        <AnimatedVirtualHostCanvas
          avatar={activeAvatar}
          renderMode={ctrl.avatarRenderMode === '2D' ? '2D' : '3D'}
          isSpeaking={ctrl.isHostSpeaking}
          isSynthesizing={ctrl.isSynthesizingVoice}
          activeText={ctrl.activeSpokenText}
          wordPulse={ctrl.spokenWordPulse}
          behavior={ctrl.selectedBehavior}
          gesturePulse={ctrl.gesturePulse}
          audioLevel={ctrl.speechAudioLevel}
          backdropMode={stageBackdrop}
        />
      ) : (
        <div className="relative w-full h-full">
          <img
            src={ctrl.customHostPhotoUrl || DEFAULT_PHOTO_HOST}
            alt="Foto avatar host"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          {stageBackdrop === 'STUDIO' && (
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/30" />
          )}
        </div>
      )}

      {/* Top Stage Overlay Controls */}
      <div
        className={`absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none transition-opacity ${
          isChromaCleanCapture ? 'opacity-0 hover:opacity-100' : 'opacity-100'
        }`}
      >
        <div className="pointer-events-auto flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-950/90 border border-white/10 text-xs text-slate-200">
          <span className="font-medium">
            {ctrl.avatarRenderMode === 'PHOTO'
              ? 'Foto Host'
              : `${ctrl.avatarRenderMode} ${activeAvatar.displayName} · ${activeAvatar.badge}`}
          </span>
          <span aria-hidden="true" className="text-slate-500">·</span>
          <span className="text-slate-300">
            {ctrl.isSynthesizingVoice
              ? 'Menyintesis suara...'
              : ctrl.isHostSpeaking
              ? 'Sedang berbicara'
              : ctrl.config.autoPilotEnabled
              ? `Auto-Pilot (${ctrl.autoPilotCountdownSec ?? ctrl.config.autoPilotIdleSec} dtk)`
              : 'Siap siaran'}
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 flex-wrap justify-end">
          {!fullscreenMode && (
            <div
              className="flex items-center p-0.5 rounded-lg bg-slate-950/90 border border-white/10 text-[11px]"
              role="group"
              aria-label="Latar Stage OBS"
            >
              {(
                [
                  { id: 'STUDIO', label: 'Studio' },
                  { id: 'GREEN_SCREEN', label: 'Green' },
                  { id: 'BLUE_SCREEN', label: 'Blue' },
                ] as { id: StageBackdropMode; label: string }[]
              ).map((bg) => (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() =>
                    ctrl.setConfig((c) => ({ ...c, stageBackdropMode: bg.id }))
                  }
                  className={`px-2 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                    stageBackdrop === bg.id
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {bg.label}
                </button>
              ))}
            </div>
          )}
          <div
            className="flex items-center p-0.5 rounded-lg bg-slate-950/90 border border-white/10 text-[11px]"
            role="group"
            aria-label="Mode Visual Host"
          >
            {(
              [
                { id: '3D', label: 'Kepala 3D' },
                { id: '2D', label: '2D Ekspresif' },
                { id: 'PHOTO', label: 'Foto' },
              ] as { id: AvatarRenderMode; label: string }[]
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => ctrl.setAvatarRenderMode(mode.id)}
                className={`px-2 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                  ctrl.avatarRenderMode === mode.id
                    ? 'bg-cyan-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => photoInputRef.current?.click()}
            className="p-2 rounded-lg bg-slate-950/90 border border-white/10 text-slate-200 hover:bg-slate-900 transition-colors"
            title="Unggah foto avatar"
            aria-label="Unggah foto avatar"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          {ctrl.isHostSpeaking && (
            <button
              type="button"
              onClick={ctrl.stopAllSpeech}
              className="p-2 rounded-lg bg-rose-600/90 text-white hover:bg-rose-500 transition-colors"
              title="Hentikan suara"
              aria-label="Hentikan suara"
            >
              <Square className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={onToggleCleanStage}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-950/90 border border-white/10 text-xs font-medium text-slate-200 hover:bg-slate-900 transition-colors whitespace-nowrap"
            title="Clean Stage untuk Window Capture OBS (F11)"
          >
            {fullscreenMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{fullscreenMode ? 'Keluar Stage' : 'Clean Stage'}</span>
          </button>
        </div>
      </div>

      {/* Live Subtitle Bar */}
      {ctrl.activeSpokenText && (
        <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 w-[90%] max-w-2xl px-4 py-2.5 rounded-xl bg-slate-950/90 border border-white/10 text-center">
          <p className="text-sm font-medium text-slate-100 leading-relaxed">{ctrl.activeSpokenText}</p>
        </div>
      )}
    </div>
  );

  if (isCleanStage) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950">
        {renderStage(true)}
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handlePhotoUpload}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <input
        ref={photoInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handlePhotoUpload}
      />

      {/* Main 2-Column Desktop Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Broadcast Stage + Avatar Selector + Gestures + Direct Speech */}
        <div className="xl:col-span-7 space-y-4">
          {renderStage(false)}

          {/* 34 3D Head Models (Human & Characters) & 18 Facial Expressions */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Model Kepala ({VIRTUAL_AVATARS.length} Wajah · 3D & 2D Ekspresif)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Pilih wajah manusia atau karakter (termasuk Pakdhe Joyo 2D) · Bisa 3D maupun 2D
                </p>
              </div>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-[11px]">
                {(
                  [
                    { id: 'ALL', label: `Semua (${VIRTUAL_AVATARS.length})` },
                    {
                      id: 'HUMAN',
                      label: `Manusia (${VIRTUAL_AVATARS.filter((a) => a.category === 'HUMAN').length})`,
                    },
                    {
                      id: 'CHARACTER',
                      label: `Karakter (${VIRTUAL_AVATARS.filter((a) => a.category === 'CHARACTER').length})`,
                    },
                  ] as { id: AvatarCategory; label: string }[]
                ).map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setAvatarCategoryFilter(cat.id)}
                    className={`px-2 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                      avatarCategoryFilter === cat.id
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-cyan-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="max-h-48 overflow-y-auto grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5 pr-1">
              {filteredAvatars.map((av) => {
                const selected = ctrl.selectedAvatarStyle === av.id && ctrl.useAnimatedAvatar;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      ctrl.setSelectedAvatarStyle(av.id);
                      if (av.preferredRenderMode) {
                        ctrl.setAvatarRenderMode(av.preferredRenderMode);
                      } else if (av.id === 'PAKDHE') {
                        ctrl.setAvatarRenderMode('3D');
                      } else if (ctrl.avatarRenderMode === 'PHOTO') {
                        ctrl.setAvatarRenderMode('3D');
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors ${
                      selected
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: av.accentColor }}
                      />
                      <span className="text-xs font-semibold truncate">{av.displayName}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                      {av.badge}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* 18 Expressive Facial Triggers */}
            <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Ekspresi Wajah ({AVATAR_BEHAVIORS.length} Mode)</span>
                <span>Klik untuk uji ekspresi langsung</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {AVATAR_BEHAVIORS.map((b) => {
                  const active = ctrl.selectedBehavior === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        ctrl.setSelectedBehavior(b.id);
                        ctrl.triggerGesture(b.id);
                      }}
                      className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Direct Host Speech Prompt */}
          <form
            onSubmit={handleDirectSpeak}
            className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5"
          >
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-medium text-slate-800 dark:text-slate-200">
                Ucapkan Teks Langsung (Voice-Over Host)
              </span>
              <span>{ctrl.voiceEngineStatus}</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={directSpeakText}
                onChange={(e) => setDirectSpeakText(e.target.value)}
                placeholder="Ketik kalimat untuk langsung diucapkan host..."
                className="flex-1 px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={!directSpeakText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Ucapkan
              </button>
            </div>
          </form>
        </div>

        {/* Right: Mode Live Otomatis 24/7 + Ngobrol / Curhat / Tanya Apa Saja + AI Brain & Voice + TikTok Relay */}
        <div className="xl:col-span-5 space-y-4">
          {/* Mode Live Otomatis (Bisa Ditinggal 24/7) */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <Bot className="w-4 h-4 text-cyan-500 mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Mode Live Otomatis (Bisa Ditinggal)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {ctrl.config.autoPilotEnabled ? (
                      <>
                        {ctrl.isGeneratingAutoPilot
                          ? 'Menyiapkan bahan bicara...'
                          : ctrl.isHostSpeaking || ctrl.isSynthesizingVoice
                          ? 'Host sedang berbicara'
                          : `Menyapa otomatis dalam ${ctrl.autoPilotCountdownSec ?? ctrl.config.autoPilotIdleSec} dtk`}
                        {' · '}Antrean: {ctrl.queuedReplyCount}
                        {' · '}Segmen: {ctrl.autoPilotSpokenCount}
                        {ctrl.isKeepAwakeActive ? ' · Keep-Awake Aktif' : ''}
                      </>
                    ) : (
                      'Host otomatis menyapa saat chat sepi, menyaring spam, & mencegah PC sleep.'
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={ctrl.config.autoPilotEnabled}
                onClick={() =>
                  ctrl.setConfig((c) => {
                    const next = !c.autoPilotEnabled;
                    return next
                      ? {
                          ...c,
                          autoPilotEnabled: true,
                          autoReplyEnabled: true,
                          speakAloudEnabled: true,
                        }
                      : { ...c, autoPilotEnabled: false };
                  })
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  ctrl.config.autoPilotEnabled
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {ctrl.config.autoPilotEnabled ? 'Otomatis ON' : 'Aktifkan'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={() => void ctrl.runAutoPilotMonologue()}
                disabled={
                  ctrl.isGeneratingAutoPilot ||
                  ctrl.isHostSpeaking ||
                  ctrl.isSynthesizingVoice
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                {ctrl.isGeneratingAutoPilot ? 'Menyiapkan...' : 'Bicara Sekarang'}
              </button>

              <button
                type="button"
                onClick={() => setShowAutoPilotSettings((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>{showAutoPilotSettings ? 'Tutup Pengaturan' : 'Atur Jeda & Topik'}</span>
              </button>
            </div>

            {showAutoPilotSettings && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="space-y-1 block">
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span>Jeda hening anti-sepi</span>
                      <span className="font-mono tabular-nums">{ctrl.config.autoPilotIdleSec} dtk</span>
                    </div>
                    <input
                      type="range"
                      min={15}
                      max={120}
                      step={5}
                      value={ctrl.config.autoPilotIdleSec}
                      onChange={(e) =>
                        ctrl.setConfig((c) => ({
                          ...c,
                          autoPilotIdleSec: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-cyan-500"
                    />
                  </label>

                  <label className="space-y-1 block">
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                      <span>Cooldown antarkomentar</span>
                      <span className="font-mono tabular-nums">{ctrl.config.replyCooldownSec} dtk</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={15}
                      step={1}
                      value={ctrl.config.replyCooldownSec}
                      onChange={(e) =>
                        ctrl.setConfig((c) => ({
                          ...c,
                          replyCooldownSec: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-cyan-500"
                    />
                  </label>
                </div>

                <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Sambung ulang TikTok Relay otomatis jika putus
                  </span>
                  <input
                    type="checkbox"
                    checked={ctrl.config.autoReconnectRelay}
                    onChange={(e) =>
                      ctrl.setConfig((c) => ({
                        ...c,
                        autoReconnectRelay: e.target.checked,
                      }))
                    }
                    className="accent-cyan-500"
                  />
                </label>

                <div className="space-y-1">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Topik / Catatan Siaran (dibahas bergantian saat sepi)
                  </label>
                  <textarea
                    rows={3}
                    value={ctrl.config.autoPilotTopics}
                    onChange={(e) =>
                      ctrl.setConfig((c) => ({ ...c, autoPilotTopics: e.target.value }))
                    }
                    placeholder="Tulis topik obrolan, cerita bersambung, atau info produk per baris..."
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 resize-y"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Ngobrol, Curhat, Cerita & Tanya Apa Saja */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Ngobrol, Curhat & Tanya Apa Saja
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeMode.description}
                </p>
              </div>
              {ctrl.comments.length > 0 && (
                <button
                  type="button"
                  onClick={ctrl.clearComments}
                  className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-500 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Bersihkan
                </button>
              )}
            </div>

            {/* Conversation Mode Presets */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {HOST_MODE_PRESETS.map((preset, idx) => {
                const selected = ctrl.config.hostModePreset === preset.id;
                const isOddLast =
                  HOST_MODE_PRESETS.length % 2 === 1 && idx === HOST_MODE_PRESETS.length - 1;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => ctrl.applyHostModePreset(preset.id)}
                    className={`px-2.5 py-2 rounded-lg border text-left transition-colors ${
                      isOddLast ? 'sm:col-span-2' : ''
                    } ${
                      selected
                        ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-semibold'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="text-xs truncate">{preset.label}</div>
                  </button>
                );
              })}
            </div>

            {/* Quick Starters */}
            <div className="flex flex-wrap gap-1.5">
              {activeMode.starters.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  onClick={() =>
                    ctrl.sendManualHostComment(
                      viewerName,
                      starter.text,
                      ctrl.config.hostModePreset === 'LIVE_SELLING' ? 'COMMENT' : 'CHAT'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <MessageSquare className="w-3 h-3 text-cyan-500" />
                  {starter.label}
                </button>
              ))}
              {ctrl.config.hostModePreset === 'LIVE_SELLING' && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      ctrl.sendManualHostComment('Budi_99', 'Mengirim Rose x5', 'GIFT')
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    <Gift className="w-3 h-3 text-amber-500" />
                    Simulasi Gift
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      ctrl.sendManualHostComment('Sinta_Live', 'Baru saja mengikuti live!', 'FOLLOW')
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                  >
                    <UserPlus className="w-3 h-3 text-emerald-500" />
                    Simulasi Follow
                  </button>
                </>
              )}
            </div>

            {/* Chat / Curhat / Voice Input */}
            <form onSubmit={handleSendManual} className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={viewerName}
                  onChange={(e) => setViewerName(e.target.value)}
                  placeholder="Nama kamu"
                  className="w-24 px-2.5 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                <input
                  type="text"
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Tulis cerita, curhat, atau tanya apa saja..."
                  className="flex-1 px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                />
                {ctrl.isVoiceChatRecording ? (
                  <button
                    type="button"
                    onClick={() => void ctrl.stopVoiceChatRecordingAndAsk(viewerName)}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
                    title="Berhenti rekam & kirim ke AI"
                  >
                    <Square className="w-3.5 h-3.5" />
                    Kirim Suara
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void ctrl.startVoiceChatRecording()}
                    disabled={ctrl.isTranscribingVoiceChat}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors"
                    title="Cerita atau tanya pakai mikrofon"
                    aria-label="Rekam suara untuk tanya atau curhat"
                  >
                    <Mic className="w-4 h-4 text-cyan-500" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={!commentText.trim()}
                  className="p-2 rounded-lg bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 transition-colors"
                  aria-label="Kirim pesan ke AI"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
              {ctrl.isTranscribingVoiceChat && (
                <div className="text-xs text-cyan-600 dark:text-cyan-400">
                  Mengenali ucapan suaramu...
                </div>
              )}
            </form>

            {ctrl.lastAiError && (
              <div className="px-3 py-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                {ctrl.lastAiError}
              </div>
            )}

            {/* Conversation Feed */}
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {ctrl.comments.length === 0 ? (
                <div className="py-7 text-center text-xs text-slate-500 dark:text-slate-400">
                  Ketik curhat, minta cerita, atau tanyakan apa saja di atas — atau tekan ikon mikrofon untuk langsung ngobrol.
                </div>
              ) : (
                ctrl.comments.map((item) => (
                  <div
                    key={item.event.id}
                    className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {item.event.nickname}{' '}
                        {item.event.type !== 'CHAT' && (
                          <span className="font-normal text-slate-500">· {item.event.type}</span>
                        )}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {item.replyStatus === 'GENERATING'
                          ? 'Berpikir...'
                          : item.replyStatus === 'REPLIED'
                          ? 'Dijawab'
                          : item.replyStatus === 'FAILED'
                          ? 'Gagal'
                          : 'Menunggu'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-300">{item.event.content}</p>
                    {item.aiReply && (
                      <div className="pt-1.5 border-t border-slate-200/60 dark:border-slate-800 flex items-start justify-between gap-2">
                        <p className="text-xs text-cyan-700 dark:text-cyan-300 leading-relaxed">
                          {activeAvatar.displayName}: {item.aiReply}
                        </p>
                        <button
                          type="button"
                          onClick={() => ctrl.enqueueSpeech(item.aiReply!)}
                          className="p-1 rounded text-cyan-600 dark:text-cyan-400 hover:bg-cyan-500/10 shrink-0"
                          title="Ucapkan ulang"
                          aria-label="Ucapkan ulang balasan"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    {item.replyStatus !== 'GENERATING' && !item.aiReply && (
                      <button
                        type="button"
                        onClick={() => void ctrl.replyToEvent(item.event)}
                        className="text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                      >
                        Jawab dengan AI
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Otak AI Host & Suara Gemini Neural */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAiPanel((s) => !s)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-500" />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Kepribadian AI & Karakter Suara
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {ctrl.config.voiceEngineMode === 'GEMINI_NEURAL'
                      ? `Suara Neural: ${activeVoice.displayName} (${activeVoice.characterNote})`
                      : 'Suara Windows Offline'}
                  </div>
                </div>
              </div>
              {showAiPanel ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
            </button>

            {showAiPanel && (
              <div className="p-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Jawab Otomatis AI
                    </span>
                    <input
                      type="checkbox"
                      checked={ctrl.config.autoReplyEnabled}
                      onChange={(e) =>
                        ctrl.setConfig((c) => ({ ...c, autoReplyEnabled: e.target.checked }))
                      }
                      className="accent-cyan-500"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Bacakan Suara TTS
                    </span>
                    <input
                      type="checkbox"
                      checked={ctrl.config.speakAloudEnabled}
                      onChange={(e) =>
                        ctrl.setConfig((c) => ({ ...c, speakAloudEnabled: e.target.checked }))
                      }
                      className="accent-cyan-500"
                    />
                  </label>
                </div>

                {/* Persona Prompt */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Instruksi Gaya Bicara & Peran AI
                  </label>
                  <textarea
                    rows={3}
                    value={ctrl.config.hostPersonaPrompt}
                    onChange={(e) =>
                      ctrl.setConfig((c) => ({ ...c, hostPersonaPrompt: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500 resize-y"
                  />
                </div>

                {/* Voice Engine Mode */}
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80">
                  <button
                    type="button"
                    onClick={() =>
                      ctrl.setConfig((c) => ({ ...c, voiceEngineMode: 'GEMINI_NEURAL' }))
                    }
                    className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors ${
                      ctrl.config.voiceEngineMode === 'GEMINI_NEURAL'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-cyan-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Suara AI Natural ({GEMINI_VOICES.length} Suara)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      ctrl.setConfig((c) => ({ ...c, voiceEngineMode: 'DEVICE_LOCAL' }))
                    }
                    className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-md transition-colors ${
                      ctrl.config.voiceEngineMode === 'DEVICE_LOCAL'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-cyan-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Suara Windows Offline
                  </button>
                </div>

                {/* Style Presets */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Gaya Bicara
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={ctrl.testSelectedVoice}
                        className="inline-flex items-center gap-1 text-xs font-medium text-cyan-600 dark:text-cyan-400 hover:underline"
                      >
                        <Play className="w-3 h-3" />
                        Test Suara
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowVoicePicker((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        {showVoicePicker ? 'Tutup Daftar Suara' : 'Pilih Karakter Suara'}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {VOICE_STYLE_PRESETS.map((p) => {
                      const active = ctrl.config.voiceStylePreset === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            ctrl.setConfig((c) => ({ ...c, voiceStylePreset: p.id }))
                          }
                          className={`px-2.5 py-1 text-xs rounded-md border whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-cyan-500/15 border-cyan-500 text-cyan-700 dark:text-cyan-300 font-medium'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Voice Picker Modal/Inline Drawer */}
                {showVoicePicker && ctrl.config.voiceEngineMode === 'GEMINI_NEURAL' && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {GEMINI_VOICES.length} Karakter Suara Gemini Neural
                      </span>
                      <div className="flex gap-1">
                        {(['ALL', 'FEMALE', 'MALE'] as VoiceGender[]).map((g) => (
                          <button
                            key={g}
                            type="button"
                            onClick={() => setVoiceGenderFilter(g)}
                            className={`px-2 py-0.5 text-[11px] rounded ${
                              voiceGenderFilter === g
                                ? 'bg-cyan-500 text-slate-950 font-semibold'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {g === 'ALL' ? 'Semua' : g === 'FEMALE' ? 'Cewek' : 'Cowok'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="max-h-48 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
                      {filteredVoices.map((v) => {
                        const selected = ctrl.config.geminiVoiceId === v.id;
                        return (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              ctrl.setConfig((c) => ({ ...c, geminiVoiceId: v.id }))
                            }
                            className={`p-2 rounded-lg border text-left transition-colors ${
                              selected
                                ? 'bg-cyan-500/15 border-cyan-500'
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                            }`}
                          >
                            <div className="flex items-center justify-between text-xs font-semibold text-slate-900 dark:text-slate-100">
                              <span>{v.displayName}</span>
                              <span className="text-[10px] text-slate-500">
                                {v.gender === 'FEMALE' ? 'Cewek' : 'Cowok'}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {v.characterNote}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showVoicePicker && ctrl.config.voiceEngineMode === 'DEVICE_LOCAL' && (
                  <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Suara Bawaan Windows ({ctrl.availableLocalVoices.length} tersedia)
                    </label>
                    <select
                      value={ctrl.config.localVoiceName}
                      onChange={(e) =>
                        ctrl.setConfig((c) => ({ ...c, localVoiceName: e.target.value }))
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                    >
                      <option value="">Otomatis (Indonesia / Default)</option>
                      {ctrl.availableLocalVoices.map((v) => (
                        <option key={v.name} value={v.name}>
                          {v.name} ({v.lang})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Optional Collapsible TikTok Live Relay Connector */}
          <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowRelayPanel((s) => !s)}
              className="w-full px-4 py-3 flex items-center justify-between text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="flex items-center gap-2">
                <Radio className="w-4 h-4 text-cyan-500" />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Relay Komentar TikTok Live (Opsional)
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {ctrl.tiktokRelayStatus.statusMessage} · {ctrl.tiktokRelayStatus.totalComments} komen ·{' '}
                    {ctrl.tiktokRelayStatus.totalGifts} gift
                    {ctrl.config.autoReconnectRelay ? ' · Auto-Reconnect' : ''}
                  </div>
                </div>
              </div>
              {showRelayPanel ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showRelayPanel && (
              <div className="p-4 pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={ctrl.config.tiktokRelayUrl}
                    onChange={(e) =>
                      ctrl.setConfig((c) => ({ ...c, tiktokRelayUrl: e.target.value }))
                    }
                    placeholder="ws://127.0.0.1:8765"
                    className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:border-cyan-500"
                  />
                  {ctrl.tiktokRelayStatus.state === 'CONNECTED' ? (
                    <button
                      type="button"
                      onClick={ctrl.disconnectTikTokRelay}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-500 transition-colors whitespace-nowrap shrink-0"
                    >
                      Putuskan
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => ctrl.connectTikTokRelay()}
                      className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-cyan-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
                    >
                      Hubungkan Relay
                    </button>
                  )}
                </div>
                {ctrl.tiktokRelayStatus.errorMessage && (
                  <div className="text-xs text-rose-500">{ctrl.tiktokRelayStatus.errorMessage}</div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
