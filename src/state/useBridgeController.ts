import { useCallback, useEffect, useRef, useState } from 'react';
import { inferExpressionFromReply } from '../data/avatarCatalog';
import { HOST_MODE_PRESETS, findHostModePreset } from '../data/personaPresets';
import { findGeminiVoice, findVoiceStylePreset } from '../data/voiceCatalog';
import { WindowsMicRecorder } from '../utils/audioUtils';
import type {
  AvatarBehaviorId,
  AvatarGesturePulse,
  AvatarRenderMode,
  AudioInputMode,
  BridgeConfig,
  BridgeJobEntity,
  BridgeLogEntity,
  HealthStatus,
  HostModePresetId,
  InferenceParams,
  LiveStreamTelemetry,
  RemoteAvatar,
  SpokenWordPulse,
  StudioMode,
  TikTokCommentItem,
  TikTokEventType,
  TikTokLiveEvent,
  TikTokRelayStatus,
  VirtualAvatarStyleId,
} from '../types/bridge';

const CONFIG_KEY = 'musetalk_win_config_v1';
const JOBS_KEY = 'musetalk_win_jobs_v1';
const LOGS_KEY = 'musetalk_win_logs_v1';

const OLD_DEFAULT_SELLING_PROMPT =
  'Kamu adalah host TikTok Live yang ramah, energik, dan persuasif dalam bahasa Indonesia. Jawab pertanyaan penonton dengan singkat (1-2 kalimat alami untuk langsung diucapkan), sopan, sapa nama penanya, dan arahkan untuk cek keranjang kuning atau tanya detail produk.';

export const DEFAULT_BRIDGE_CONFIG: BridgeConfig = {
  baseUrl: 'http://127.0.0.1:8000',
  healthPath: '/health',
  avatarsPath: '/api/v1/avatars',
  synthesizePath: '/api/v1/synthesize',
  jobStatusPath: '/api/v1/jobs/{job_id}',
  wsPath: '/ws/stream',
  authToken: '',
  defaultFps: 25,
  defaultBboxShift: 0,
  defaultBatchSize: 8,
  defaultExtraMargin: 10,
  defaultParsingMode: 'jaw',
  darkThemeEnabled: true,
  tiktokRelayUrl: 'ws://127.0.0.1:8765',
  tiktokUsername: '',
  hostModePreset: 'CHAT_CURHAT',
  hostPersonaPrompt: HOST_MODE_PRESETS[0].prompt,
  autoReplyEnabled: true,
  speakAloudEnabled: true,
  autoPilotEnabled: false,
  autoPilotIdleSec: 30,
  autoPilotTopics:
    'Sapa penonton baru yang mampir ke live.\nBuka sesi curhat atau tanya apa saja di kolom komentar.\nCeritakan fakta unik atau kisah ringan yang bikin rileks.',
  autoReconnectRelay: true,
  replyCooldownSec: 4,
  stageBackdropMode: 'STUDIO',
  voiceEngineMode: 'GEMINI_NEURAL',
  geminiVoiceId: 'Leda',
  voiceStylePreset: 'FRIENDLY_HOST',
  localVoiceName: '',
  localPitch: 1.04,
  localSpeed: 1.03,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useBridgeController() {
  const [config, setConfig] = useState<BridgeConfig>(() => {
    const stored = loadJson<Partial<BridgeConfig>>(CONFIG_KEY, {});
    const merged: BridgeConfig = {
      ...DEFAULT_BRIDGE_CONFIG,
      ...stored,
    };
    if (stored.hostPersonaPrompt === OLD_DEFAULT_SELLING_PROMPT && !stored.hostModePreset) {
      merged.hostModePreset = 'CHAT_CURHAT';
      merged.hostPersonaPrompt = HOST_MODE_PRESETS[0].prompt;
    }
    return merged;
  });
  const [jobs, setJobs] = useState<BridgeJobEntity[]>(() => loadJson<BridgeJobEntity[]>(JOBS_KEY, []));
  const [logs, setLogs] = useState<BridgeLogEntity[]>(() => loadJson<BridgeLogEntity[]>(LOGS_KEY, []));

  // Bridge Health & Remote Avatars
  const [healthStatus, setHealthStatus] = useState<HealthStatus | null>(null);
  const [isCheckingHealth, setIsCheckingHealth] = useState(false);
  const [remoteAvatars, setRemoteAvatars] = useState<RemoteAvatar[]>([]);
  const [isLoadingAvatars, setIsLoadingAvatars] = useState(false);

  // Live Host State
  const [comments, setComments] = useState<TikTokCommentItem[]>([]);
  const [avatarRenderMode, setAvatarRenderMode] = useState<AvatarRenderMode>('3D');
  const useAnimatedAvatar = avatarRenderMode !== 'PHOTO';
  const setUseAnimatedAvatar = useCallback((animated: boolean) => {
    setAvatarRenderMode((prev) => (animated ? (prev === 'PHOTO' ? '3D' : prev) : 'PHOTO'));
  }, []);
  const [selectedAvatarStyle, setSelectedAvatarStyle] = useState<VirtualAvatarStyleId>('NOVA');
  const [selectedBehavior, setSelectedBehavior] = useState<AvatarBehaviorId>('AUTO');
  const [gesturePulse, setGesturePulse] = useState<AvatarGesturePulse>({ behavior: 'AUTO', sequence: 0 });
  const [customHostPhotoUrl, setCustomHostPhotoUrl] = useState<string | null>(null);
  const [totalRepliesSpoken, setTotalRepliesSpoken] = useState(0);
  const [lastAiError, setLastAiError] = useState<string | null>(null);
  const [isVoiceChatRecording, setIsVoiceChatRecording] = useState(false);
  const [isTranscribingVoiceChat, setIsTranscribingVoiceChat] = useState(false);
  const voiceChatRecorderRef = useRef<WindowsMicRecorder>(new WindowsMicRecorder());

  // Unattended Auto-Pilot State
  const [autoPilotCountdownSec, setAutoPilotCountdownSec] = useState<number | null>(null);
  const [isGeneratingAutoPilot, setIsGeneratingAutoPilot] = useState(false);
  const [autoPilotSpokenCount, setAutoPilotSpokenCount] = useState(0);
  const [queuedReplyCount, setQueuedReplyCount] = useState(0);
  const [isKeepAwakeActive, setIsKeepAwakeActive] = useState(false);

  const lastActivityAtRef = useRef<number>(Date.now());
  const recentMonologuesRef = useRef<string[]>([]);
  const replyQueueRef = useRef<TikTokLiveEvent[]>([]);
  const isProcessingQueueRef = useRef(false);
  const recentSpamMapRef = useRef<Map<string, number>>(new Map());
  const manualRelayDisconnectRef = useRef(false);
  const relayReconnectTimerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  // Voice & Lip-Sync State
  const [isHostSpeaking, setIsHostSpeaking] = useState(false);
  const [isSynthesizingVoice, setIsSynthesizingVoice] = useState(false);
  const [activeSpokenText, setActiveSpokenText] = useState('');
  const [spokenWordPulse, setSpokenWordPulse] = useState<SpokenWordPulse>({
    sequence: 0,
    activeChar: 'a',
    intensity: 0,
  });
  const [speechAudioLevel, setSpeechAudioLevel] = useState(0);
  const [voiceEngineStatus, setVoiceEngineStatus] = useState('Siap (Gemini Neural TTS + Offline)');
  const [availableLocalVoices, setAvailableLocalVoices] = useState<SpeechSynthesisVoice[]>([]);

  // TikTok Relay WS
  const [tiktokRelayStatus, setTiktokRelayStatus] = useState<TikTokRelayStatus>({
    state: 'DISCONNECTED',
    statusMessage: 'Relay belum terhubung',
    totalComments: 0,
    totalGifts: 0,
  });
  const tiktokWsRef = useRef<WebSocket | null>(null);

  // Studio State
  const [studioMode, setStudioMode] = useState<StudioMode>('BATCH_RENDER');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarLabel, setAvatarLabel] = useState('Default Studio Host');
  const [selectedRemoteAvatar, setSelectedRemoteAvatar] = useState<RemoteAvatar | null>(null);
  const [audioInputMode, setAudioInputMode] = useState<AudioInputMode>('MICROPHONE');
  const [recordedWavBlob, setRecordedWavBlob] = useState<Blob | null>(null);
  const [uploadedAudioFile, setUploadedAudioFile] = useState<File | null>(null);
  const [audioLabel, setAudioLabel] = useState('Belum ada audio');
  const [ttsStudioText, setTtsStudioText] = useState('');
  const [wsTtsPrompt, setWsTtsPrompt] = useState('');
  const [inferenceParams, setInferenceParams] = useState<InferenceParams>(() => ({
    fps: config.defaultFps,
    bboxShift: config.defaultBboxShift,
    batchSize: config.defaultBatchSize,
    extraMargin: config.defaultExtraMargin,
    parsingMode: config.defaultParsingMode,
  }));
  const [isSynthesizingJob, setIsSynthesizingJob] = useState(false);
  const [studioBanner, setStudioBanner] = useState<string | null>(null);
  const [studioError, setStudioError] = useState<string | null>(null);
  const [activePlayerJob, setActivePlayerJob] = useState<BridgeJobEntity | null>(null);

  // Mic & Audio Preview
  const micRecorderRef = useRef<WindowsMicRecorder>(new WindowsMicRecorder());
  const [isRecordingWav, setIsRecordingWav] = useState(false);
  const [isStreamingMic, setIsStreamingMic] = useState(false);
  const [micRmsLevel, setMicRmsLevel] = useState(0);
  const [recordingDurationMs, setRecordingDurationMs] = useState(0);
  const [isPlayingPreview, setIsPlayingPreview] = useState(false);
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);

  // MuseTalk Live WebSocket
  const museWsRef = useRef<WebSocket | null>(null);
  const [wsTelemetry, setWsTelemetry] = useState<LiveStreamTelemetry>({
    state: 'DISCONNECTED',
    framesReceived: 0,
    bytesSent: 0,
    serverFps: 0,
    latencyMs: 0,
    statusMessage: 'Idle',
  });
  const [latestLiveFrameUrl, setLatestLiveFrameUrl] = useState<string | null>(null);

  // Audio playback refs for Gemini TTS
  const activeAudioCtxRef = useRef<AudioContext | null>(null);
  const activeAudioElRef = useRef<HTMLAudioElement | null>(null);
  const visemeTimerRef = useRef<number | null>(null);
  const speechQueueRef = useRef<{ text: string; onDone?: () => void }[]>([]);
  const isSpeakingLoopRef = useRef(false);

  const configRef = useRef(config);
  configRef.current = config;
  const commentsRef = useRef(comments);
  commentsRef.current = comments;

  const appendLog = useCallback(
    (level: BridgeLogEntity['level'], endpoint: string, summary: string, detail: string) => {
      const entry: BridgeLogEntity = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        level,
        endpoint,
        summary,
        detail,
        timestamp: Date.now(),
      };
      setLogs((prev) => [entry, ...prev].slice(0, 250));
    },
    []
  );

  // Sync theme to <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', config.darkThemeEnabled);
  }, [config.darkThemeEnabled]);

  // Persist state
  useEffect(() => {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  }, [config]);

  useEffect(() => {
    localStorage.setItem(JOBS_KEY, JSON.stringify(jobs));
  }, [jobs]);

  useEffect(() => {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  }, [logs]);

  // Load Windows SpeechSynthesis voices
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      setAvailableLocalVoices(voices);
    };
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, []);

  // Recording timer
  useEffect(() => {
    if (!isRecordingWav) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      setRecordingDurationMs(Date.now() - started);
    }, 100);
    return () => window.clearInterval(timer);
  }, [isRecordingWav]);

  const stopAllSpeech = useCallback(() => {
    speechQueueRef.current = [];
    isSpeakingLoopRef.current = false;
    if (visemeTimerRef.current) {
      window.clearInterval(visemeTimerRef.current);
      visemeTimerRef.current = null;
    }
    if (activeAudioElRef.current) {
      activeAudioElRef.current.pause();
      activeAudioElRef.current = null;
    }
    if (activeAudioCtxRef.current) {
      void activeAudioCtxRef.current.close();
      activeAudioCtxRef.current = null;
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsHostSpeaking(false);
    setIsSynthesizingVoice(false);
    setSpeechAudioLevel(0);
    setActiveSpokenText('');
  }, []);

  const triggerVisemeTicker = useCallback((text: string) => {
    if (visemeTimerRef.current) {
      window.clearInterval(visemeTimerRef.current);
    }
    const cleanChars = text.replace(/[^a-zA-Z]/g, '') || 'aeiou';
    let idx = 0;
    visemeTimerRef.current = window.setInterval(() => {
      const ch = cleanChars[idx % cleanChars.length] || 'a';
      idx += 1;
      setSpokenWordPulse({
        sequence: idx,
        activeChar: ch,
        intensity: 0.75,
      });
    }, 95);
  }, []);

  const speakWithBrowserTts = useCallback(
    (text: string): Promise<void> => {
      return new Promise((resolve) => {
        if (!('speechSynthesis' in window)) {
          resolve();
          return;
        }
        const cfg = configRef.current;
        const preset = findVoiceStylePreset(cfg.voiceStylePreset);
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'id-ID';
        utter.pitch = Math.max(0.5, Math.min(2, cfg.localPitch * preset.pitchMultiplier));
        utter.rate = Math.max(0.5, Math.min(2, cfg.localSpeed * preset.rateMultiplier));

        const chosenVoice = availableLocalVoices.find((v) => v.name === cfg.localVoiceName)
          || availableLocalVoices.find((v) => v.lang.toLowerCase().startsWith('id'));
        if (chosenVoice) {
          utter.voice = chosenVoice;
        }

        utter.onstart = () => {
          setIsHostSpeaking(true);
          setActiveSpokenText(text);
          setSpeechAudioLevel(0.65);
          triggerVisemeTicker(text);
        };
        utter.onend = () => {
          if (visemeTimerRef.current) {
            window.clearInterval(visemeTimerRef.current);
            visemeTimerRef.current = null;
          }
          setIsHostSpeaking(false);
          setSpeechAudioLevel(0);
          resolve();
        };
        utter.onerror = () => {
          if (visemeTimerRef.current) {
            window.clearInterval(visemeTimerRef.current);
            visemeTimerRef.current = null;
          }
          setIsHostSpeaking(false);
          setSpeechAudioLevel(0);
          resolve();
        };

        window.speechSynthesis.speak(utter);
      });
    },
    [availableLocalVoices, triggerVisemeTicker]
  );

  const playWavBase64 = useCallback(
    (audioBase64: string, mimeType: string, transcript: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        const audio = new Audio(`data:${mimeType};base64,${audioBase64}`);
        activeAudioElRef.current = audio;

        let raf = 0;
        let analyser: AnalyserNode | null = null;
        let dataArr: Uint8Array<ArrayBuffer> | null = null;

        try {
          const ctx = new AudioContext();
          activeAudioCtxRef.current = ctx;
          const src = ctx.createMediaElementSource(audio);
          analyser = ctx.createAnalyser();
          analyser.fftSize = 256;
          dataArr = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
          src.connect(analyser);
          analyser.connect(ctx.destination);
        } catch {
          analyser = null;
        }

        const tickLevel = () => {
          if (analyser && dataArr) {
            analyser.getByteFrequencyData(dataArr);
            let sum = 0;
            for (let i = 0; i < dataArr.length; i += 1) sum += dataArr[i];
            const avg = sum / dataArr.length / 255;
            setSpeechAudioLevel(Math.min(1, avg * 2.4));
          }
          if (!audio.paused && !audio.ended) {
            raf = requestAnimationFrame(tickLevel);
          }
        };

        audio.onplay = () => {
          setIsHostSpeaking(true);
          setActiveSpokenText(transcript);
          triggerVisemeTicker(transcript);
          raf = requestAnimationFrame(tickLevel);
        };

        const cleanup = () => {
          cancelAnimationFrame(raf);
          if (visemeTimerRef.current) {
            window.clearInterval(visemeTimerRef.current);
            visemeTimerRef.current = null;
          }
          setIsHostSpeaking(false);
          setSpeechAudioLevel(0);
          if (activeAudioCtxRef.current) {
            void activeAudioCtxRef.current.close();
            activeAudioCtxRef.current = null;
          }
          activeAudioElRef.current = null;
        };

        audio.onended = () => {
          cleanup();
          resolve();
        };
        audio.onerror = () => {
          cleanup();
          reject(new Error('Gagal memutar audio WAV dari Gemini TTS.'));
        };

        void audio.play().catch((err) => {
          cleanup();
          reject(err);
        });
      });
    },
    [triggerVisemeTicker]
  );

  const processSpeechQueue = useCallback(async () => {
    if (isSpeakingLoopRef.current) return;
    isSpeakingLoopRef.current = true;

    while (speechQueueRef.current.length > 0) {
      const next = speechQueueRef.current.shift();
      if (!next) break;
      const cfg = configRef.current;

      try {
        if (cfg.voiceEngineMode === 'GEMINI_NEURAL') {
          setIsSynthesizingVoice(true);
          setActiveSpokenText(next.text);
          const preset = findVoiceStylePreset(cfg.voiceStylePreset);
          const voice = findGeminiVoice(cfg.geminiVoiceId);
          const effectiveStylePrompt =
            cfg.voiceStylePreset === 'MEDOK_JAWA' || !voice.preferredStylePrompt
              ? preset.stylePrompt
              : cfg.voiceStylePreset === 'AUTO_BY_EXPRESSION'
              ? voice.preferredStylePrompt
              : `${voice.preferredStylePrompt}, ${preset.stylePrompt}`;
          setVoiceEngineStatus(`Menyintesis suara ${voice.displayName}...`);

          const res = await fetch('/api/ai/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: next.text,
              voiceName: voice.apiVoiceName || voice.id,
              stylePrompt: effectiveStylePrompt,
            }),
          });
          setIsSynthesizingVoice(false);

          if (!res.ok) {
            const errJson = (await res.json().catch(() => ({}))) as { error?: string };
            throw new Error(errJson.error || `HTTP ${res.status}`);
          }

          const payload = (await res.json()) as {
            audioBase64: string;
            mimeType: string;
            modelUsed: string;
          };
          setVoiceEngineStatus(`Suara Neural aktif (${voice.displayName} · ${payload.modelUsed})`);
          await playWavBase64(payload.audioBase64, payload.mimeType, next.text);
        } else {
          setVoiceEngineStatus('Memutar suara Windows Offline');
          await speakWithBrowserTts(next.text);
        }
        setTotalRepliesSpoken((n) => n + 1);
      } catch (err) {
        setIsSynthesizingVoice(false);
        const msg = err instanceof Error ? err.message : 'Gagal TTS';
        setVoiceEngineStatus(`Fallback ke suara Windows (${msg})`);
        appendLog('ERROR', '/api/ai/tts', 'Gemini TTS fallback ke Windows TTS', msg);
        await speakWithBrowserTts(next.text);
        setTotalRepliesSpoken((n) => n + 1);
      } finally {
        next.onDone?.();
      }
    }

    isSpeakingLoopRef.current = false;
    setActiveSpokenText('');
  }, [appendLog, playWavBase64, speakWithBrowserTts]);

  const enqueueSpeech = useCallback(
    (text: string, onDone?: () => void) => {
      const clean = text.trim();
      if (!clean) return;
      speechQueueRef.current.push({ text: clean, onDone });
      void processSpeechQueue();
    },
    [processSpeechQueue]
  );

  const testSelectedVoice = useCallback(() => {
    const voice = findGeminiVoice(configRef.current.geminiVoiceId);
    enqueueSpeech(voice.sampleLine);
  }, [enqueueSpeech]);

  // Generate AI reply for a TikTok Live Event
  const replyToEvent = useCallback(
    async (event: TikTokLiveEvent) => {
      const cfg = configRef.current;
      setLastAiError(null);
      setComments((prev) =>
        prev.map((item) =>
          item.event.id === event.id
            ? { ...item, replyStatus: 'GENERATING', errorMessage: undefined }
            : item
        )
      );

      if (event.type === 'GIFT') {
        setGesturePulse((p) => ({ behavior: 'GIFT_EXCITED', sequence: p.sequence + 1 }));
      } else if (event.type === 'FOLLOW') {
        setGesturePulse((p) => ({ behavior: 'WAVE_HI', sequence: p.sequence + 1 }));
      } else {
        setGesturePulse((p) => ({ behavior: 'READ_COMMENTS', sequence: p.sequence + 1 }));
      }

      const recentHistory = commentsRef.current
        .filter((c) => c.replyStatus === 'REPLIED' && c.aiReply)
        .slice(0, 6)
        .reverse()
        .map((c) => `${c.event.nickname}: ${c.event.content} -> Host: ${c.aiReply}`);

      try {
        const res = await fetch('/api/ai/reply', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            event: {
              type: event.type,
              nickname: event.nickname,
              username: event.username,
              content: event.content,
            },
            personaPrompt: cfg.hostPersonaPrompt,
            recentHistory,
          }),
        });

        const data = (await res.json()) as { reply?: string; modelUsed?: string; error?: string };
        if (!res.ok || !data.reply) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }

        setComments((prev) =>
          prev.map((item) =>
            item.event.id === event.id
              ? { ...item, replyStatus: 'REPLIED', aiReply: data.reply, modelUsed: data.modelUsed }
              : item
          )
        );
        appendLog('AI', '/api/ai/reply', `Balas ${event.nickname}`, data.reply);

        const mood = inferExpressionFromReply(data.reply, event.type);
        setGesturePulse((p) => ({ behavior: mood, sequence: p.sequence + 1 }));

        if (cfg.speakAloudEnabled) {
          enqueueSpeech(data.reply, () => {
            lastActivityAtRef.current = Date.now();
          });
        } else {
          lastActivityAtRef.current = Date.now();
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membalas pesan.';
        setLastAiError(msg);
        setComments((prev) =>
          prev.map((item) =>
            item.event.id === event.id
              ? { ...item, replyStatus: 'FAILED', errorMessage: msg }
              : item
          )
        );
        appendLog('ERROR', '/api/ai/reply', 'Gagal Gemini AI reply', msg);
      }
    },
    [appendLog, enqueueSpeech]
  );

  const processReplyQueue = useCallback(async () => {
    if (isProcessingQueueRef.current) return;
    isProcessingQueueRef.current = true;

    while (replyQueueRef.current.length > 0) {
      const next = replyQueueRef.current.shift();
      setQueuedReplyCount(replyQueueRef.current.length);
      if (!next) break;
      await replyToEvent(next);
      const cooldownMs = Math.max(0, (configRef.current.replyCooldownSec || 0) * 1000);
      if (cooldownMs > 0 && replyQueueRef.current.length > 0) {
        await new Promise((r) => setTimeout(r, cooldownMs));
      }
    }

    isProcessingQueueRef.current = false;
    lastActivityAtRef.current = Date.now();
  }, [replyToEvent]);

  const pushIncomingEvent = useCallback(
    (event: TikTokLiveEvent) => {
      // Anti-spam filter for external stream comments
      if (event.type === 'COMMENT') {
        const normalized = event.content.trim().toLowerCase();
        if (normalized.length < 2) return;
        const now = Date.now();
        const prevTs = recentSpamMapRef.current.get(normalized);
        if (prevTs && now - prevTs < 25_000) {
          return;
        }
        recentSpamMapRef.current.set(normalized, now);
        if (recentSpamMapRef.current.size > 100) {
          const oldestKey = recentSpamMapRef.current.keys().next().value;
          if (oldestKey) recentSpamMapRef.current.delete(oldestKey);
        }
      }

      setComments((prev) => [{ event, replyStatus: 'PENDING' as const }, ...prev].slice(0, 80));

      if (!configRef.current.autoReplyEnabled) return;

      if (event.type === 'CHAT') {
        void replyToEvent(event);
        return;
      }

      // Gift/Follow prioritized ahead of normal comments; cap queue at 8
      if (event.type === 'GIFT' || event.type === 'FOLLOW') {
        replyQueueRef.current.unshift(event);
      } else {
        replyQueueRef.current.push(event);
      }
      if (replyQueueRef.current.length > 8) {
        replyQueueRef.current = replyQueueRef.current.slice(0, 8);
      }
      setQueuedReplyCount(replyQueueRef.current.length);
      void processReplyQueue();
    },
    [processReplyQueue, replyToEvent]
  );

  const sendManualHostComment = useCallback(
    (nickname: string, content: string, type: TikTokEventType = 'CHAT') => {
      const clean = content.trim();
      if (!clean) return;
      const ev: TikTokLiveEvent = {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        nickname: nickname.trim() || 'Kamu',
        username: (nickname.trim() || 'kamu').replace(/^@/, '').toLowerCase(),
        content: clean,
        timestamp: Date.now(),
      };
      pushIncomingEvent(ev);
    },
    [pushIncomingEvent]
  );

  const applyHostModePreset = useCallback((presetId: HostModePresetId) => {
    const preset = findHostModePreset(presetId);
    if (preset.defaultAvatarId) {
      setSelectedAvatarStyle(preset.defaultAvatarId);
      setAvatarRenderMode(preset.defaultAvatarId === 'PAKDHE_2D' ? '2D' : '3D');
    }
    setConfig((c) => ({
      ...c,
      hostModePreset: preset.id,
      hostPersonaPrompt: preset.prompt,
      voiceStylePreset: preset.defaultStylePreset,
      geminiVoiceId: preset.defaultVoiceId ?? c.geminiVoiceId,
      autoPilotTopics:
        preset.id === 'PAKDHE_JAWA' && c.autoPilotTopics === DEFAULT_BRIDGE_CONFIG.autoPilotTopics
          ? 'Wejangan santai Pakdhe soal sabar, kerja keras, lan rezeki.\nNanya kabar anak-anak muda yang lagi galau atau lembur malam.\nCerita petuah Jawa ringan ben hati penonton ayem.'
          : c.autoPilotTopics,
    }));
  }, []);

  const startVoiceChatRecording = useCallback(async () => {
    setLastAiError(null);
    try {
      await voiceChatRecorderRef.current.start((rms) => setMicRmsLevel(rms));
      setIsVoiceChatRecording(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Izin mikrofon ditolak.';
      setLastAiError(msg);
    }
  }, []);

  const stopVoiceChatRecordingAndAsk = useCallback(
    async (nickname = 'Kamu') => {
      const wavBlob = voiceChatRecorderRef.current.stop();
      setIsVoiceChatRecording(false);
      setMicRmsLevel(0);
      if (!wavBlob) return;

      setIsTranscribingVoiceChat(true);
      try {
        const form = new FormData();
        form.append('audio', wavBlob, 'voice_chat.wav');
        const res = await fetch('/api/ai/transcribe', {
          method: 'POST',
          body: form,
        });
        const data = (await res.json()) as { text?: string; error?: string };
        if (!res.ok || !data.text) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }
        sendManualHostComment(nickname, data.text, 'CHAT');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal mengenali suara.';
        setLastAiError(msg);
        appendLog('ERROR', '/api/ai/transcribe', 'Gagal transkripsi suara', msg);
      } finally {
        setIsTranscribingVoiceChat(false);
      }
    },
    [appendLog, sendManualHostComment]
  );

  const runAutoPilotMonologue = useCallback(async () => {
    if (isGeneratingAutoPilot || isHostSpeaking || isSynthesizingVoice) return;
    const cfg = configRef.current;
    setIsGeneratingAutoPilot(true);
    setLastAiError(null);
    lastActivityAtRef.current = Date.now();

    try {
      const res = await fetch('/api/ai/autopilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personaPrompt: cfg.hostPersonaPrompt,
          topics: cfg.autoPilotTopics,
          recentMonologues: recentMonologuesRef.current.slice(-6),
          modePreset: cfg.hostModePreset,
        }),
      });
      const data = (await res.json()) as { text?: string; modelUsed?: string; error?: string };
      if (!res.ok || !data.text) {
        throw new Error(data.error || `HTTP ${res.status}`);
      }

      const monologueText = data.text;
      recentMonologuesRef.current = [...recentMonologuesRef.current, monologueText].slice(-10);
      setAutoPilotSpokenCount((n) => n + 1);
      const mood = inferExpressionFromReply(monologueText);
      setGesturePulse((p) => ({
        behavior: mood,
        sequence: p.sequence + 1,
      }));

      const autoItem: TikTokCommentItem = {
        event: {
          id: `auto_${Date.now()}`,
          type: 'CHAT',
          nickname: 'Auto-Pilot',
          username: 'autopilot',
          content: 'Segmen siaran otomatis (saat jeda)',
          timestamp: Date.now(),
        },
        replyStatus: 'REPLIED',
        aiReply: monologueText,
        modelUsed: data.modelUsed,
      };
      setComments((prev) => [autoItem, ...prev].slice(0, 80));
      appendLog('AI', '/api/ai/autopilot', 'Monolog Auto-Pilot', monologueText);

      if (cfg.speakAloudEnabled) {
        enqueueSpeech(monologueText, () => {
          lastActivityAtRef.current = Date.now();
        });
      } else {
        lastActivityAtRef.current = Date.now();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat segmen Auto-Pilot.';
      setLastAiError(msg);
      appendLog('ERROR', '/api/ai/autopilot', 'Auto-Pilot error', msg);
    } finally {
      setIsGeneratingAutoPilot(false);
    }
  }, [appendLog, enqueueSpeech, isGeneratingAutoPilot, isHostSpeaking, isSynthesizingVoice]);

  // Keep-Awake (Wake Lock + Electron PowerSaveBlocker) while Auto-Pilot is active
  useEffect(() => {
    let active = true;
    const syncWakeLock = async () => {
      if (config.autoPilotEnabled) {
        if (window.windowsBridge?.setKeepAwake) {
          const ok = await window.windowsBridge.setKeepAwake(true);
          if (active) setIsKeepAwakeActive(ok);
        }
        if ('wakeLock' in navigator && navigator.wakeLock) {
          try {
            wakeLockRef.current = await navigator.wakeLock.request('screen');
            if (active) setIsKeepAwakeActive(true);
          } catch {
            // WakeLock unavailable in iframe/tab
          }
        }
      } else {
        if (window.windowsBridge?.setKeepAwake) {
          await window.windowsBridge.setKeepAwake(false);
        }
        if (wakeLockRef.current) {
          try {
            await wakeLockRef.current.release();
          } catch {
            // ignore
          }
          wakeLockRef.current = null;
        }
        if (active) setIsKeepAwakeActive(false);
      }
    };
    void syncWakeLock();
    return () => {
      active = false;
    };
  }, [config.autoPilotEnabled]);

  // Auto-Pilot Idle Timer Loop (Unattended "Anti-Sepi")
  useEffect(() => {
    if (!config.autoPilotEnabled) {
      setAutoPilotCountdownSec(null);
      return;
    }

    lastActivityAtRef.current = Date.now();
    const timer = window.setInterval(() => {
      if (
        isHostSpeaking ||
        isSynthesizingVoice ||
        isGeneratingAutoPilot ||
        isProcessingQueueRef.current ||
        replyQueueRef.current.length > 0
      ) {
        lastActivityAtRef.current = Date.now();
        setAutoPilotCountdownSec(configRef.current.autoPilotIdleSec);
        return;
      }

      const idleTargetMs = Math.max(10, configRef.current.autoPilotIdleSec) * 1000;
      const elapsed = Date.now() - lastActivityAtRef.current;
      const remainingSec = Math.max(0, Math.ceil((idleTargetMs - elapsed) / 1000));
      setAutoPilotCountdownSec(remainingSec);

      if (elapsed >= idleTargetMs) {
        lastActivityAtRef.current = Date.now();
        void runAutoPilotMonologue();
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [config.autoPilotEnabled, isGeneratingAutoPilot, isHostSpeaking, isSynthesizingVoice, runAutoPilotMonologue]);

  // TikTok Live Relay WebSocket connection with Auto-Reconnect
  const disconnectTikTokRelay = useCallback(() => {
    manualRelayDisconnectRef.current = true;
    if (relayReconnectTimerRef.current) {
      window.clearTimeout(relayReconnectTimerRef.current);
      relayReconnectTimerRef.current = null;
    }
    if (tiktokWsRef.current) {
      tiktokWsRef.current.close(1000, 'Client disconnected');
      tiktokWsRef.current = null;
    }
    setTiktokRelayStatus((prev) => ({
      ...prev,
      state: 'DISCONNECTED',
      statusMessage: 'Relay belum terhubung',
    }));
  }, []);

  const connectTikTokRelay = useCallback(
    (relayUrlOverride?: string) => {
      if (relayReconnectTimerRef.current) {
        window.clearTimeout(relayReconnectTimerRef.current);
        relayReconnectTimerRef.current = null;
      }
      if (tiktokWsRef.current) {
        tiktokWsRef.current.close(1000, 'Reconnecting');
        tiktokWsRef.current = null;
      }
      manualRelayDisconnectRef.current = false;

      const url = (relayUrlOverride ?? configRef.current.tiktokRelayUrl).trim();
      if (!/^wss?:\/\//i.test(url)) {
        setTiktokRelayStatus((prev) => ({
          ...prev,
          state: 'ERROR',
          statusMessage: 'URL tidak valid',
          errorMessage: 'URL Relay harus diawali ws:// atau wss://',
        }));
        return;
      }

      setTiktokRelayStatus((prev) => ({
        ...prev,
        state: 'CONNECTING',
        statusMessage: `Menghubungkan ke ${url}...`,
        errorMessage: undefined,
      }));

      try {
        const ws = new WebSocket(url);
        tiktokWsRef.current = ws;

        ws.onopen = () => {
          setTiktokRelayStatus((prev) => ({
            ...prev,
            state: 'CONNECTED',
            statusMessage: 'Terhubung ke stream komentar TikTok',
            errorMessage: undefined,
          }));
          appendLog('WS', url, 'TikTok Live relay connected', url);
        };

        ws.onmessage = (msgEvent) => {
          try {
            const json = JSON.parse(String(msgEvent.data)) as Record<string, unknown>;
            const evName = String(json.event || json.type || 'comment').toLowerCase();
            const nickname = String(json.user || json.nickname || 'Penonton');
            const username = String(json.username || json.uniqueId || nickname);

            if (evName === 'comment' || evName === 'chat') {
              const text = String(json.comment || json.message || json.text || '');
              if (text.trim()) {
                setTiktokRelayStatus((s) => ({ ...s, totalComments: s.totalComments + 1 }));
                pushIncomingEvent({
                  id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                  type: 'COMMENT',
                  nickname,
                  username,
                  content: text,
                  timestamp: Date.now(),
                });
              }
            } else if (evName === 'gift') {
              const giftName = String(json.giftName || json.gift || 'Gift');
              const count = Number(json.repeatCount || json.count || 1);
              setTiktokRelayStatus((s) => ({ ...s, totalGifts: s.totalGifts + 1 }));
              pushIncomingEvent({
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                type: 'GIFT',
                nickname,
                username,
                content: `Mengirim ${giftName} x${count}`,
                timestamp: Date.now(),
              });
            } else if (evName === 'follow') {
              pushIncomingEvent({
                id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                type: 'FOLLOW',
                nickname,
                username,
                content: 'Baru saja mengikuti live!',
                timestamp: Date.now(),
              });
            }
          } catch {
            // ignore non-JSON frames
          }
        };

        ws.onerror = () => {
          setTiktokRelayStatus((prev) => ({
            ...prev,
            state: 'ERROR',
            statusMessage: 'Gagal terhubung ke relay',
            errorMessage: `Pastikan script Python TikTokLive Relay aktif di ${url}`,
          }));
          appendLog('ERROR', url, 'TikTok Live relay error', `Gagal koneksi ke ${url}`);
        };

        ws.onclose = (ev) => {
          const shouldReconnect =
            !manualRelayDisconnectRef.current && configRef.current.autoReconnectRelay;
          setTiktokRelayStatus((prev) => ({
            ...prev,
            state: 'DISCONNECTED',
            statusMessage: shouldReconnect
              ? 'Terputus, menyambung ulang otomatis dalam 6 detik...'
              : ev.reason || `Koneksi ditutup (${ev.code})`,
          }));
          if (shouldReconnect && !relayReconnectTimerRef.current) {
            relayReconnectTimerRef.current = window.setTimeout(() => {
              relayReconnectTimerRef.current = null;
              if (!manualRelayDisconnectRef.current) {
                connectTikTokRelay(url);
              }
            }, 6000);
          }
        };
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal membuka WebSocket';
        setTiktokRelayStatus((prev) => ({
          ...prev,
          state: 'ERROR',
          statusMessage: 'Error WebSocket',
          errorMessage: msg,
        }));
      }
    },
    [appendLog, pushIncomingEvent]
  );

  // MuseTalk Server Health & Avatars
  const checkServerHealth = useCallback(
    async (overrideConfig?: BridgeConfig) => {
      const cfg = overrideConfig || configRef.current;
      setIsCheckingHealth(true);
      try {
        const res = await fetch('/api/bridge/health', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            baseUrl: cfg.baseUrl,
            healthPath: cfg.healthPath,
            authToken: cfg.authToken,
          }),
        });
        const data = (await res.json()) as HealthStatus;
        setHealthStatus(data);
        appendLog(
          data.reachable ? 'HTTP' : 'ERROR',
          `${cfg.baseUrl}${cfg.healthPath}`,
          data.reachable ? `Health OK (${data.latencyMs}ms)` : `Health unreachable`,
          data.errorMessage || data.rawPayload || data.status
        );
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Network error';
        setHealthStatus({
          reachable: false,
          status: 'Error',
          latencyMs: 0,
          rawPayload: '',
          errorMessage: msg,
        });
      } finally {
        setIsCheckingHealth(false);
      }
    },
    [appendLog]
  );

  const loadRemoteAvatars = useCallback(async () => {
    const cfg = configRef.current;
    setIsLoadingAvatars(true);
    try {
      const res = await fetch('/api/bridge/avatars', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          baseUrl: cfg.baseUrl,
          avatarsPath: cfg.avatarsPath,
          authToken: cfg.authToken,
        }),
      });
      const data = (await res.json()) as { avatars?: RemoteAvatar[]; error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const list = data.avatars || [];
      setRemoteAvatars(list);
      appendLog('HTTP', `${cfg.baseUrl}${cfg.avatarsPath}`, `Loaded ${list.length} avatars`, '');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memuat daftar avatar';
      setStudioError(msg);
      appendLog('ERROR', `${cfg.baseUrl}${cfg.avatarsPath}`, 'Load avatars failed', msg);
    } finally {
      setIsLoadingAvatars(false);
    }
  }, [appendLog]);

  // Studio WAV Recording
  const startWavRecording = useCallback(async () => {
    setStudioError(null);
    try {
      await micRecorderRef.current.start((rms) => setMicRmsLevel(rms));
      setIsRecordingWav(true);
      setRecordingDurationMs(0);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Izin mikrofon ditolak';
      setStudioError(msg);
    }
  }, []);

  const stopWavRecording = useCallback(() => {
    const wav = micRecorderRef.current.stop();
    setIsRecordingWav(false);
    setMicRmsLevel(0);
    if (wav) {
      setRecordedWavBlob(wav);
      setAudioInputMode('MICROPHONE');
      setAudioLabel(`Rekaman Mikrofon (${(wav.size / 1024).toFixed(1)} KB WAV)`);
    }
  }, []);

  const playRecordedPreview = useCallback(() => {
    if (isPlayingPreview && previewAudioRef.current) {
      previewAudioRef.current.pause();
      previewAudioRef.current = null;
      setIsPlayingPreview(false);
      return;
    }
    const sourceBlob = recordedWavBlob || uploadedAudioFile;
    if (!sourceBlob) return;
    const url = URL.createObjectURL(sourceBlob);
    const audio = new Audio(url);
    previewAudioRef.current = audio;
    audio.onplay = () => setIsPlayingPreview(true);
    audio.onended = () => {
      setIsPlayingPreview(false);
      URL.revokeObjectURL(url);
    };
    void audio.play();
  }, [isPlayingPreview, recordedWavBlob, uploadedAudioFile]);

  // Batch Synthesize via MuseTalk Bridge Proxy
  const submitBatchRender = useCallback(async () => {
    const cfg = configRef.current;
    setStudioError(null);
    setStudioBanner(null);

    if (audioInputMode === 'MICROPHONE' && !recordedWavBlob) {
      setStudioError('Rekam suara mikrofon terlebih dahulu sebelum render.');
      return;
    }
    if (audioInputMode === 'AUDIO_FILE' && !uploadedAudioFile) {
      setStudioError('Pilih file audio (.wav / .mp3) terlebih dahulu.');
      return;
    }
    if (audioInputMode === 'BRIDGE_TTS' && !ttsStudioText.trim()) {
      setStudioError('Masukkan teks TTS untuk disintesis oleh server MuseTalk.');
      return;
    }

    setIsSynthesizingJob(true);
    const jobId = `job_${Date.now()}`;
    const started = Date.now();

    try {
      const form = new FormData();
      form.append('baseUrl', cfg.baseUrl);
      form.append('synthesizePath', cfg.synthesizePath);
      if (cfg.authToken) form.append('authToken', cfg.authToken);

      if (avatarFile) {
        form.append('avatar', avatarFile, avatarFile.name);
      } else if (selectedRemoteAvatar) {
        form.append('avatar_id', selectedRemoteAvatar.id);
      }

      if (audioInputMode === 'MICROPHONE' && recordedWavBlob) {
        form.append('audio', recordedWavBlob, 'mic_recording.wav');
      } else if (audioInputMode === 'AUDIO_FILE' && uploadedAudioFile) {
        form.append('audio', uploadedAudioFile, uploadedAudioFile.name);
      } else if (audioInputMode === 'BRIDGE_TTS') {
        form.append('tts_text', ttsStudioText.trim());
      }

      form.append('fps', String(inferenceParams.fps));
      form.append('bbox_shift', String(inferenceParams.bboxShift));
      form.append('batch_size', String(inferenceParams.batchSize));
      form.append('extra_margin', String(inferenceParams.extraMargin));
      form.append('parsing_mode', inferenceParams.parsingMode);

      const res = await fetch('/api/bridge/synthesize', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json()) as {
        success?: boolean;
        remoteJobId?: string;
        videoDataUrl?: string;
        videoUrl?: string;
        latencyMs?: number;
        errorMessage?: string;
      };

      const latencyMs = data.latencyMs || Date.now() - started;

      if (!res.ok || !data.success) {
        throw new Error(data.errorMessage || `HTTP ${res.status}`);
      }

      const newJob: BridgeJobEntity = {
        id: jobId,
        remoteJobId: data.remoteJobId,
        avatarLabel,
        audioLabel:
          audioInputMode === 'BRIDGE_TTS' ? `TTS: ${ttsStudioText.slice(0, 32)}` : audioLabel,
        mode: 'BATCH_RENDER',
        status: data.videoDataUrl || data.videoUrl ? 'COMPLETED' : 'PROCESSING',
        fps: inferenceParams.fps,
        bboxShift: inferenceParams.bboxShift,
        batchSize: inferenceParams.batchSize,
        latencyMs,
        videoUrl: data.videoDataUrl || data.videoUrl,
        createdAt: Date.now(),
      };

      setJobs((prev) => [newJob, ...prev]);
      setStudioBanner(
        newJob.status === 'COMPLETED'
          ? `Render selesai dalam ${latencyMs} ms dan tersimpan di tab Renders.`
          : `Job ${data.remoteJobId} dikirim ke server MuseTalk.`
      );
      appendLog('HTTP', `${cfg.baseUrl}${cfg.synthesizePath}`, 'Batch render submitted', `Latency ${latencyMs}ms`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim batch render';
      setStudioError(msg);
      const failedJob: BridgeJobEntity = {
        id: jobId,
        avatarLabel,
        audioLabel,
        mode: 'BATCH_RENDER',
        status: 'FAILED',
        fps: inferenceParams.fps,
        bboxShift: inferenceParams.bboxShift,
        batchSize: inferenceParams.batchSize,
        latencyMs: Date.now() - started,
        errorMessage: msg,
        createdAt: Date.now(),
      };
      setJobs((prev) => [failedJob, ...prev]);
      appendLog('ERROR', `${cfg.baseUrl}${cfg.synthesizePath}`, 'Batch render failed', msg);
    } finally {
      setIsSynthesizingJob(false);
    }
  }, [
    appendLog,
    audioInputMode,
    audioLabel,
    avatarFile,
    avatarLabel,
    inferenceParams,
    recordedWavBlob,
    selectedRemoteAvatar,
    ttsStudioText,
    uploadedAudioFile,
  ]);

  // MuseTalk Live WebSocket
  const disconnectMuseWs = useCallback(() => {
    if (isStreamingMic) {
      micRecorderRef.current.stop();
      setIsStreamingMic(false);
      setMicRmsLevel(0);
    }
    if (museWsRef.current) {
      try {
        museWsRef.current.send(JSON.stringify({ type: 'stop_session' }));
        museWsRef.current.close(1000, 'Closed by client');
      } catch {
        // ignore
      }
      museWsRef.current = null;
    }
    setWsTelemetry({
      state: 'DISCONNECTED',
      framesReceived: 0,
      bytesSent: 0,
      serverFps: 0,
      latencyMs: 0,
      statusMessage: 'Idle',
    });
  }, [isStreamingMic]);

  const connectMuseWs = useCallback(() => {
    disconnectMuseWs();
    const cfg = configRef.current;
    const cleanBase = cfg.baseUrl
      .trim()
      .replace(/\/+$/, '')
      .replace(/^https:\/\//i, 'wss://')
      .replace(/^http:\/\//i, 'ws://');
    const wsPath = cfg.wsPath.startsWith('/') ? cfg.wsPath : `/${cfg.wsPath}`;
    const wsUrl = `${cleanBase}${wsPath}`;

    setWsTelemetry((prev) => ({
      ...prev,
      state: 'CONNECTING',
      statusMessage: `Menghubungkan ke ${wsUrl}...`,
      errorMessage: undefined,
    }));

    try {
      const ws = new WebSocket(wsUrl);
      ws.binaryType = 'arraybuffer';
      museWsRef.current = ws;
      let lastFrameTs = 0;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'start_session',
            avatar_id: selectedRemoteAvatar?.id || 'default',
            fps: inferenceParams.fps,
            bbox_shift: inferenceParams.bboxShift,
            batch_size: inferenceParams.batchSize,
            extra_margin: inferenceParams.extraMargin,
            parsing_mode: inferenceParams.parsingMode,
            sample_rate: 16000,
          })
        );
        setWsTelemetry((prev) => ({
          ...prev,
          state: 'CONNECTED',
          statusMessage: 'Streaming Live WebSocket aktif',
        }));
        appendLog('WS', wsUrl, 'MuseTalk WS connected', wsUrl);
      };

      ws.onmessage = (ev) => {
        if (ev.data instanceof ArrayBuffer) {
          const blob = new Blob([ev.data], { type: 'image/jpeg' });
          const url = URL.createObjectURL(blob);
          setLatestLiveFrameUrl((old) => {
            if (old) URL.revokeObjectURL(old);
            return url;
          });
          const now = Date.now();
          const delta = lastFrameTs > 0 ? Math.max(1, now - lastFrameTs) : 40;
          lastFrameTs = now;
          const fps = Math.min(120, 1000 / delta);
          setWsTelemetry((prev) => ({
            ...prev,
            framesReceived: prev.framesReceived + 1,
            serverFps: prev.framesReceived === 0 ? fps : prev.serverFps * 0.7 + fps * 0.3,
            latencyMs: delta,
          }));
        } else {
          try {
            const json = JSON.parse(String(ev.data)) as Record<string, unknown>;
            if (typeof json.frame_base64 === 'string') {
              setLatestLiveFrameUrl(`data:image/jpeg;base64,${json.frame_base64}`);
              setWsTelemetry((prev) => ({
                ...prev,
                framesReceived: prev.framesReceived + 1,
              }));
            }
          } catch {
            // ignore
          }
        }
      };

      ws.onerror = () => {
        setWsTelemetry((prev) => ({
          ...prev,
          state: 'ERROR',
          statusMessage: 'Error WebSocket',
          errorMessage: `Gagal terhubung ke ${wsUrl}`,
        }));
      };

      ws.onclose = (ev) => {
        setWsTelemetry((prev) => ({
          ...prev,
          state: 'DISCONNECTED',
          statusMessage: ev.reason || `Koneksi ditutup (${ev.code})`,
        }));
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuka WebSocket';
      setWsTelemetry((prev) => ({
        ...prev,
        state: 'ERROR',
        statusMessage: 'Error',
        errorMessage: msg,
      }));
    }
  }, [appendLog, disconnectMuseWs, inferenceParams, selectedRemoteAvatar]);

  const toggleLiveMicStream = useCallback(async () => {
    if (isStreamingMic) {
      micRecorderRef.current.stop();
      setIsStreamingMic(false);
      setMicRmsLevel(0);
      return;
    }
    try {
      await micRecorderRef.current.start(
        (rms) => setMicRmsLevel(rms),
        (pcmBytes) => {
          const ws = museWsRef.current;
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(pcmBytes);
            setWsTelemetry((prev) => ({
              ...prev,
              bytesSent: prev.bytesSent + pcmBytes.byteLength,
            }));
          }
        }
      );
      setIsStreamingMic(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengakses mikrofon';
      setStudioError(msg);
    }
  }, [isStreamingMic]);

  const sendWsTtsPrompt = useCallback(() => {
    const clean = wsTtsPrompt.trim();
    if (!clean) return;
    const ws = museWsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'tts_prompt', text: clean }));
      setWsTtsPrompt('');
      appendLog('WS', configRef.current.wsPath, 'Sent WS TTS prompt', clean);
    }
  }, [appendLog, wsTtsPrompt]);

  return {
    config,
    setConfig,
    jobs,
    setJobs,
    logs,
    clearLogs: () => setLogs([]),
    healthStatus,
    isCheckingHealth,
    checkServerHealth,
    remoteAvatars,
    isLoadingAvatars,
    loadRemoteAvatars,
    // Live host
    comments,
    clearComments: () => setComments([]),
    useAnimatedAvatar,
    setUseAnimatedAvatar,
    avatarRenderMode,
    setAvatarRenderMode,
    selectedAvatarStyle,
    setSelectedAvatarStyle,
    selectedBehavior,
    setSelectedBehavior,
    gesturePulse,
    triggerGesture: (behavior: AvatarBehaviorId) =>
      setGesturePulse((p) => ({ behavior, sequence: p.sequence + 1 })),
    customHostPhotoUrl,
    setCustomHostPhotoUrl,
    totalRepliesSpoken,
    lastAiError,
    replyToEvent,
    sendManualHostComment,
    applyHostModePreset,
    isVoiceChatRecording,
    isTranscribingVoiceChat,
    startVoiceChatRecording,
    stopVoiceChatRecordingAndAsk,
    // Unattended Auto-Pilot
    autoPilotCountdownSec,
    isGeneratingAutoPilot,
    autoPilotSpokenCount,
    queuedReplyCount,
    isKeepAwakeActive,
    runAutoPilotMonologue,
    // Voice
    isHostSpeaking,
    isSynthesizingVoice,
    activeSpokenText,
    spokenWordPulse,
    speechAudioLevel,
    voiceEngineStatus,
    availableLocalVoices,
    enqueueSpeech,
    stopAllSpeech,
    testSelectedVoice,
    // TikTok Relay
    tiktokRelayStatus,
    connectTikTokRelay,
    disconnectTikTokRelay,
    // Studio
    studioMode,
    setStudioMode,
    avatarFile,
    setAvatarFile,
    avatarPreviewUrl,
    setAvatarPreviewUrl,
    avatarLabel,
    setAvatarLabel,
    selectedRemoteAvatar,
    setSelectedRemoteAvatar,
    audioInputMode,
    setAudioInputMode,
    recordedWavBlob,
    uploadedAudioFile,
    setUploadedAudioFile,
    audioLabel,
    setAudioLabel,
    ttsStudioText,
    setTtsStudioText,
    wsTtsPrompt,
    setWsTtsPrompt,
    inferenceParams,
    setInferenceParams,
    isSynthesizingJob,
    studioBanner,
    studioError,
    activePlayerJob,
    setActivePlayerJob,
    isRecordingWav,
    startWavRecording,
    stopWavRecording,
    isStreamingMic,
    toggleLiveMicStream,
    micRmsLevel,
    recordingDurationMs,
    isPlayingPreview,
    playRecordedPreview,
    submitBatchRender,
    wsTelemetry,
    latestLiveFrameUrl,
    connectMuseWs,
    disconnectMuseWs,
    sendWsTtsPrompt,
  };
}
