import type { GeminiVoiceOption, VoiceStylePreset, VoiceStylePresetId } from '../types/bridge';

export const VOICE_STYLE_PRESETS: VoiceStylePreset[] = [
  {
    id: 'AUTO_BY_EXPRESSION',
    label: 'Otomatis',
    stylePrompt: 'warm, natural, expressive Indonesian TikTok live host',
    pitchMultiplier: 1.03,
    rateMultiplier: 1.04,
  },
  {
    id: 'FRIENDLY_HOST',
    label: 'Ramah & Ceria',
    stylePrompt: 'cheerful, warm, friendly conversational Indonesian host',
    pitchMultiplier: 1.06,
    rateMultiplier: 1.05,
  },
  {
    id: 'EXCITED_PROMO',
    label: 'Heboh Jualan',
    stylePrompt: 'excited, energetic, fast-paced upbeat live shopping host',
    pitchMultiplier: 1.12,
    rateMultiplier: 1.14,
  },
  {
    id: 'CHILL_CASUAL',
    label: 'Santai Ngobrol',
    stylePrompt: 'casual, relaxed, natural everyday friendly chat',
    pitchMultiplier: 0.98,
    rateMultiplier: 0.96,
  },
  {
    id: 'CUTE_PLAYFUL',
    label: 'Lucu & Imut',
    stylePrompt: 'playful, cute, bright bubbly animated character voice',
    pitchMultiplier: 1.2,
    rateMultiplier: 1.06,
  },
  {
    id: 'CALM_SOFT',
    label: 'Kalem & Lembut',
    stylePrompt: 'gentle, soft, polite, soothing customer service voice',
    pitchMultiplier: 0.96,
    rateMultiplier: 0.92,
  },
  {
    id: 'FUNNY_TEASING',
    label: 'Kocak & Seru',
    stylePrompt: 'lively, humorous, expressive with lighthearted amused tone',
    pitchMultiplier: 1.08,
    rateMultiplier: 1.08,
  },
  {
    id: 'WHISPER_SECRET',
    label: 'Bisik Promo',
    stylePrompt: 'softly whispered, playful secret discount reveal',
    pitchMultiplier: 0.92,
    rateMultiplier: 0.9,
  },
  {
    id: 'MEDOK_JAWA',
    label: 'Medok Jawa (Pakdhe)',
    stylePrompt:
      'warm, wise, older Javanese uncle (Pakdhe) speaking Indonesian with a thick authentic Javanese medok accent, heavy voiced b d g j consonants, calm unhurried paternal cadence, gentle comforting chuckle, and affectionate wise tone',
    pitchMultiplier: 0.88,
    rateMultiplier: 0.9,
  },
];

export const GEMINI_VOICES: GeminiVoiceOption[] = [
  // Female voices
  { id: 'Leda', displayName: 'Leda', gender: 'FEMALE', characterNote: 'Muda, manis & ceria', sampleLine: 'Halo kak! Stoknya masih ready nih, yuk langsung dicek keranjang kuningnya ya!' },
  { id: 'Sulafat', displayName: 'Sulafat', gender: 'FEMALE', characterNote: 'Hangat, ramah & akrab', sampleLine: 'Selamat datang yang baru gabung! Tanya-tanya aja di komentar ya kak.' },
  { id: 'Aoede', displayName: 'Aoede', gender: 'FEMALE', characterNote: 'Santai, ringan & natural', sampleLine: 'Iya kak, bahannya adem banget dipakai seharian, nggak bikin gerah sama sekali.' },
  { id: 'Zephyr', displayName: 'Zephyr', gender: 'FEMALE', characterNote: 'Cerah, lincah & energik', sampleLine: 'Wah makasih banget kak udah kirim gift! Semoga rezekinya makin lancar ya!' },
  { id: 'Laomedeia', displayName: 'Laomedeia', gender: 'FEMALE', characterNote: 'Semangat & heboh live', sampleLine: 'Jangan sampai kehabisan ya kak, promo spesialnya cuma pas live sekarang aja lho!' },
  { id: 'Despina', displayName: 'Despina', gender: 'FEMALE', characterNote: 'Halus, lembut & nyaman', sampleLine: 'Buat ukuran L masih aman banget kok kak, pengirimannya hari ini juga ya.' },
  { id: 'Callirrhoe', displayName: 'Callirrhoe', gender: 'FEMALE', characterNote: 'Asik & kayak ngobrol', sampleLine: 'Serius deh ini best seller banget minggu ini, warnanya juga cakep-cakep semua.' },
  { id: 'Erinome', displayName: 'Erinome', gender: 'FEMALE', characterNote: 'Jernih, rapi & jelas', sampleLine: 'Harganya lagi diskon spesial jadi lima puluh sembilan ribu aja kak.' },
  { id: 'Kore', displayName: 'Kore', gender: 'FEMALE', characterNote: 'Tegas & meyakinkan', sampleLine: 'Bisa bayar di tempat COD ke seluruh Indonesia ya kak, langsung checkout aja.' },
  { id: 'Gacrux', displayName: 'Gacrux', gender: 'FEMALE', characterNote: 'Dewasa & elegan', sampleLine: 'Kualitas jahitannya rapi banget kak, dijamin puas pas paketnya sampai.' },
  { id: 'Vindemiatrix', displayName: 'Vindemiatrix', gender: 'FEMALE', characterNote: 'Kalem & penyabar', sampleLine: 'Pelan-pelan aja pilih warnanya ya kak, kalau bingung boleh tanya aku di sini.' },
  { id: 'Autonoe', displayName: 'Autonoe', gender: 'FEMALE', characterNote: 'Ceria & bersahabat', sampleLine: 'Halo semuanya! Yang baru mampir jangan lupa tap-tap layarnya dulu ya.' },
  { id: 'Achernar', displayName: 'Achernar', gender: 'FEMALE', characterNote: 'Pelan, halus & syahdu', sampleLine: 'Makasih banyak ya kak udah nemenin live malam ini, sehat selalu.' },
  { id: 'Pulcherrima', displayName: 'Pulcherrima', gender: 'FEMALE', characterNote: 'Lugas & percaya diri', sampleLine: 'Garansi tukar ukuran kalau kebesaran atau kekecilan ya kak, aman banget.' },
  // Male voices
  {
    id: 'PakdheMedok',
    apiVoiceName: 'Alnilam',
    displayName: 'Pakdhe Joyo (Medok Jawa)',
    gender: 'MALE',
    characterNote: 'Medok Jawa, kebapakan & bijak',
    preferredStylePrompt:
      'warm, wise older Javanese uncle (Pakdhe) speaking Indonesian with a thick authentic Javanese medok accent, heavy voiced b d g j consonants, slow comforting rhythm, and gentle paternal warmth',
    sampleLine:
      'Oalah le, nduk, sini tho lungguh sik... ojo kesusu, cerito wae karo Pakdhe, ben atimu ayem.',
  },
  {
    id: 'MbahUmbriel',
    apiVoiceName: 'Umbriel',
    displayName: 'Mbah Roso (Jawa Kalem)',
    gender: 'MALE',
    characterNote: 'Medok Jawa halus, santai & adem',
    preferredStylePrompt:
      'calm, soothing elderly Javanese grandfather (Mbah) speaking Indonesian with a soft Javanese medok accent, gentle unhurried wisdom, and comforting tone',
    sampleLine:
      'Sak abot-abote gawean dina iki, sing penting awakmu wis usaha. Mengko mesthi ana dalane, le.',
  },
  { id: 'Puck', displayName: 'Puck', gender: 'MALE', characterNote: 'Lincah, kocak & ceria', sampleLine: 'Wih rame banget nih! Ayo kak komen mau dispill warna yang mana nih?' },
  { id: 'Achird', displayName: 'Achird', gender: 'MALE', characterNote: 'Ramah, santai & akrab', sampleLine: 'Halo bang, ini ready semua ukuran dari M sampai double XL ya!' },
  { id: 'Sadachbia', displayName: 'Sadachbia', gender: 'MALE', characterNote: 'Hidup, seru & antusias', sampleLine: 'Mantap! Makasih banyak gift-nya bro, gokil banget dah!' },
  { id: 'Fenrir', displayName: 'Fenrir', gender: 'MALE', characterNote: 'Heboh, bertenaga & seru', sampleLine: 'Buruan sikat sekarang kak, stok warna hitam tinggal dikit lagi nih!' },
  { id: 'Algieba', displayName: 'Algieba', gender: 'MALE', characterNote: 'Halus, adem & tenang', sampleLine: 'Bahannya katun lembut ya kak, nyaman banget dipakai buat santai maupun keluar.' },
  { id: 'Zubenelgenubi', displayName: 'Zubenelgenubi', gender: 'MALE', characterNote: 'Kasual gaya nongkrong', sampleLine: 'Santai aja kak, tanya-tanya dulu boleh banget sebelum checkout.' },
  { id: 'Charon', displayName: 'Charon', gender: 'MALE', characterNote: 'Informatif & detail', sampleLine: 'Untuk detail bahannya tebal tapi tetap ringan dan gampang menyerap keringat.' },
  { id: 'Alnilam', displayName: 'Alnilam', gender: 'MALE', characterNote: 'Mantap & berwibawa', sampleLine: 'Pastikan cek voucher gratis ongkirnya sebelum bayar ya teman-teman.' },
  { id: 'Umbriel', displayName: 'Umbriel', gender: 'MALE', characterNote: 'Rileks & kalem', sampleLine: 'Oke siap kak, nanti langsung aku spill dari deket biar kelihatan jelas ya.' },
  { id: 'Sadaltager', displayName: 'Sadaltager', gender: 'MALE', characterNote: 'Rapi & meyakinkan', sampleLine: 'Semua pesanan yang masuk sebelum jam lima sore kita kirim di hari yang sama.' },
];

export function findGeminiVoice(voiceId: string): GeminiVoiceOption {
  return GEMINI_VOICES.find((v) => v.id.toLowerCase() === voiceId.toLowerCase()) || GEMINI_VOICES[0];
}

export function findVoiceStylePreset(id: VoiceStylePresetId): VoiceStylePreset {
  return VOICE_STYLE_PRESETS.find((p) => p.id === id) || VOICE_STYLE_PRESETS[1];
}
