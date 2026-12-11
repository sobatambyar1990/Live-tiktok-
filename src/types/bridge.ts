export type NavRoute = 'live_host' | 'studio' | 'renders' | 'bridge' | 'logs' | 'guide';

export type WsConnectionState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'ERROR';

export type StudioMode = 'BATCH_RENDER' | 'LIVE_WEBSOCKET';

export type AudioInputMode = 'MICROPHONE' | 'AUDIO_FILE' | 'BRIDGE_TTS';

export type VoiceEngineMode = 'GEMINI_NEURAL' | 'DEVICE_LOCAL';

export type VoiceGender = 'ALL' | 'FEMALE' | 'MALE';

export type VoiceStylePresetId =
  | 'AUTO_BY_EXPRESSION'
  | 'FRIENDLY_HOST'
  | 'EXCITED_PROMO'
  | 'CHILL_CASUAL'
  | 'CUTE_PLAYFUL'
  | 'CALM_SOFT'
  | 'FUNNY_TEASING'
  | 'WHISPER_SECRET'
  | 'MEDOK_JAWA';

export type AvatarTrait =
  | 'CAT_EARS'
  | 'BUNNY'
  | 'PANDA'
  | 'FROG'
  | 'DINO'
  | 'BEAR'
  | 'FOX'
  | 'ROBOT'
  | 'ALIEN_ANTENNA'
  | 'CHICK_BEAK'
  | 'NERD_GLASSES'
  | 'STUDIO_BOB'
  | 'POP_STAR'
  | 'GAMER_HEADSET'
  | 'DRAGON_HORNS'
  | 'GHOST_BOO'
  | 'CRT_TV'
  | 'DEVIL_HORNS'
  | 'ANGEL_HALO'
  | 'OCTOPUS_CURL'
  | 'AXOLOTL_GILLS'
  | 'LION_MANE'
  | 'SHIBA_DOG'
  | 'MECHA_CREST'
  | 'HUMAN_HIJAB'
  | 'HUMAN_GIRL_PONY'
  | 'HUMAN_BOY_CASUAL'
  | 'HUMAN_KOREA_IDOL'
  | 'HUMAN_BOSS_SUIT'
  | 'HUMAN_BEANIE'
  | 'HUMAN_CAP_STREET'
  | 'HUMAN_CHEF_BAKER'
  | 'HUMAN_CURLY_AFRO'
  | 'HUMAN_TEACHER_GLASS'
  | 'HUMAN_PAKDHE_JAWA';

export type AvatarBehaviorId =
  | 'AUTO'
  | 'HAPPY_SMILE'
  | 'LAUGH_LOL'
  | 'WINK_PLAYFUL'
  | 'GIFT_EXCITED'
  | 'LOVE_HEART'
  | 'SHOCKED_WOW'
  | 'CONFUSED_TILT'
  | 'THINKING'
  | 'SAD_POUT'
  | 'ANGRY_GRR'
  | 'SLEEPY_BLINK'
  | 'YAWN'
  | 'SHY_BLUSH'
  | 'COOL_SMUG'
  | 'READ_COMMENTS'
  | 'NOD_AGREE'
  | 'WAVE_HI';

export type VirtualAvatarStyleId =
  | 'MOCHI'
  | 'LULU'
  | 'KERO'
  | 'BOBA'
  | 'DINO'
  | 'CICI'
  | 'MIMI'
  | 'ROBO'
  | 'PIKO'
  | 'KOKO'
  | 'MILO'
  | 'NOVA'
  | 'SORA'
  | 'RAKA'
  | 'DRAKO'
  | 'MOONA'
  | 'BIMO'
  | 'KIRA'
  | 'YUKI'
  | 'TAKO'
  | 'AXEL'
  | 'LEO'
  | 'SHIBA'
  | 'MECHA'
  | 'ALYA'
  | 'DINA'
  | 'BIMA'
  | 'HANA'
  | 'RAMA'
  | 'TAMA'
  | 'RIO'
  | 'SARI'
  | 'NAYA'
  | 'BUDI'
  | 'PAKDHE'
  | 'PAKDHE_2D';

export type AvatarCategory = 'ALL' | 'HUMAN' | 'CHARACTER';

export type AvatarRenderMode = '3D' | '2D' | 'PHOTO';

export interface VirtualAvatarConfig {
  id: VirtualAvatarStyleId;
  displayName: string;
  badge: string;
  category: Exclude<AvatarCategory, 'ALL'>;
  skinBase: string;
  skinShadow: string;
  hairColor: string;
  accentColor: string;
  jacketColor: string;
  lipColor: string;
  trait: AvatarTrait;
  preferredRenderMode?: Exclude<AvatarRenderMode, 'PHOTO'>;
}

export interface GeminiVoiceOption {
  id: string;
  apiVoiceName?: string;
  displayName: string;
  gender: Exclude<VoiceGender, 'ALL'>;
  characterNote: string;
  preferredStylePrompt?: string;
  sampleLine: string;
}

export interface VoiceStylePreset {
  id: VoiceStylePresetId;
  label: string;
  stylePrompt: string;
  pitchMultiplier: number;
  rateMultiplier: number;
}

export interface InferenceParams {
  fps: number;
  bboxShift: number;
  batchSize: number;
  extraMargin: number;
  parsingMode: 'jaw' | 'raw';
}

export type HostModePresetId =
  | 'CHAT_CURHAT'
  | 'PAKDHE_JAWA'
  | 'QNA_GENERAL'
  | 'STORYTELLING'
  | 'LIVE_SELLING';

export type StageBackdropMode = 'STUDIO' | 'GREEN_SCREEN' | 'BLUE_SCREEN';

export interface BridgeConfig {
  baseUrl: string;
  healthPath: string;
  avatarsPath: string;
  synthesizePath: string;
  jobStatusPath: string;
  wsPath: string;
  authToken: string;
  defaultFps: number;
  defaultBboxShift: number;
  defaultBatchSize: number;
  defaultExtraMargin: number;
  defaultParsingMode: 'jaw' | 'raw';
  darkThemeEnabled: boolean;
  tiktokRelayUrl: string;
  tiktokUsername: string;
  hostModePreset: HostModePresetId;
  hostPersonaPrompt: string;
  autoReplyEnabled: boolean;
  speakAloudEnabled: boolean;
  autoPilotEnabled: boolean;
  autoPilotIdleSec: number;
  autoPilotTopics: string;
  autoReconnectRelay: boolean;
  replyCooldownSec: number;
  stageBackdropMode: StageBackdropMode;
  voiceEngineMode: VoiceEngineMode;
  geminiVoiceId: string;
  voiceStylePreset: VoiceStylePresetId;
  localVoiceName: string;
  localPitch: number;
  localSpeed: number;
}

export interface HealthStatus {
  reachable: boolean;
  status: string;
  model?: string;
  gpuName?: string;
  vramUsedMb?: number;
  vramTotalMb?: number;
  latencyMs: number;
  rawPayload: string;
  errorMessage?: string;
}

export interface RemoteAvatar {
  id: string;
  name: string;
  thumbnailUrl?: string;
  defaultFps?: number;
}

export interface LiveStreamTelemetry {
  state: WsConnectionState;
  framesReceived: number;
  bytesSent: number;
  serverFps: number;
  latencyMs: number;
  statusMessage: string;
  errorMessage?: string;
}

export type TikTokEventType = 'CHAT' | 'COMMENT' | 'GIFT' | 'FOLLOW' | 'LIKE';

export interface TikTokLiveEvent {
  id: string;
  type: TikTokEventType;
  nickname: string;
  username: string;
  content: string;
  timestamp: number;
}

export interface TikTokRelayStatus {
  state: WsConnectionState;
  statusMessage: string;
  errorMessage?: string;
  totalComments: number;
  totalGifts: number;
}

export type ReplyStatus = 'PENDING' | 'GENERATING' | 'REPLIED' | 'FAILED';

export interface TikTokCommentItem {
  event: TikTokLiveEvent;
  replyStatus: ReplyStatus;
  aiReply?: string;
  modelUsed?: string;
  errorMessage?: string;
}

export interface BridgeJobEntity {
  id: string;
  remoteJobId?: string;
  avatarLabel: string;
  audioLabel: string;
  mode: StudioMode;
  status: 'COMPLETED' | 'PROCESSING' | 'FAILED';
  fps: number;
  bboxShift: number;
  batchSize: number;
  latencyMs: number;
  videoUrl?: string;
  errorMessage?: string;
  createdAt: number;
}

export interface BridgeLogEntity {
  id: string;
  level: 'HTTP' | 'WS' | 'AI' | 'ERROR';
  endpoint: string;
  summary: string;
  detail: string;
  timestamp: number;
}

export interface SpokenWordPulse {
  sequence: number;
  activeChar: string;
  intensity: number;
}

export interface AvatarGesturePulse {
  behavior: AvatarBehaviorId;
  sequence: number;
}

declare global {
  interface Window {
    windowsBridge?: {
      toggleFullscreen: () => Promise<boolean>;
      setAlwaysOnTop: (flag: boolean) => Promise<boolean>;
      setKeepAwake: (flag: boolean) => Promise<boolean>;
      getPlatformInfo: () => Promise<{
        platform: string;
        arch: string;
        electron: string;
        isPackaged: boolean;
      }>;
    };
  }
}
