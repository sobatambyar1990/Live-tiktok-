export type GuideCategory =
  | 'ALL'
  | 'QUICK_START'
  | 'TIKTOK_LIVE'
  | 'AVATAR_VOICE'
  | 'PC_GPU'
  | 'WINDOWS_EXE'
  | 'TROUBLESHOOT';

export interface GuideStepData {
  number: string;
  category: Exclude<GuideCategory, 'ALL'>;
  title: string;
  subtitle: string;
  bullets: string[];
  codeLabel?: string;
  codeSnippet?: string;
  tip?: string;
}

export const SAMPLE_PERSONA_TEMPLATE = `Kamu adalah Host Live TikTok yang ceria, ramah, dan responsif untuk Toko Baju Harian.
Aturan jawaban:
- Jawab singkat 1-2 kalimat agar cepat dibacakan suara host.
- Sapa nama penontonnya terlebih dahulu.
- Info produk: Kaos Katun Combed Rp59.000, Hoodie Fleece Rp129.000, stok ready S-XXL, bisa COD seluruh Indonesia, klik keranjang kuning kiri bawah ya!`;

export const SAMPLE_PYTHON_RELAY = `# Jalankan di Windows: pip install TikTokLive websockets
import asyncio, json, websockets
from TikTokLive import TikTokLiveClient
from TikTokLive.events import CommentEvent, GiftEvent, FollowEvent

USERNAME = "@username_tiktok_yang_sedang_live"
clients = set()

async def broadcast(payload: dict):
    if clients:
        msg = json.dumps(payload)
        await asyncio.gather(*(c.send(msg) for c in list(clients)), return_exceptions=True)

async def ws_handler(ws):
    clients.add(ws)
    try:
        await ws.wait_closed()
    finally:
        clients.discard(ws)

tt = TikTokLiveClient(unique_id=USERNAME)

@tt.on(CommentEvent)
async def on_comment(event: CommentEvent):
    await broadcast({"event": "comment", "user": event.user.nickname, "comment": event.comment})

@tt.on(GiftEvent)
async def on_gift(event: GiftEvent):
    await broadcast({"event": "gift", "user": event.user.nickname, "giftName": event.gift.name, "repeatCount": event.repeat_count})

@tt.on(FollowEvent)
async def on_follow(event: FollowEvent):
    await broadcast({"event": "follow", "user": event.user.nickname})

async def main():
    async with websockets.serve(ws_handler, "0.0.0.0", 8765):
        await tt.start()

asyncio.run(main())`;

export const GUIDE_STEPS: GuideStepData[] = [
  {
    number: '01',
    category: 'QUICK_START',
    title: 'Pilih Mode Kerja di Windows',
    subtitle: 'Bisa langsung siaran di PC tanpa GPU, atau disambung ke server MuseTalk lokal',
    bullets: [
      'Mode 1 (Standalone PC — Paling Cepat): Gunakan 14 karakter avatar animasi di tab Live Host. Komentar langsung dijawab Gemini AI dan diucapkan oleh 24 pilihan suara neural Indonesia sambil mulut karakter bergerak mengikuti suku kata.',
      'Mode 2 (TikTok Live Otomatis): Jalankan script Python TikTokLive Relay di Windows (ws://127.0.0.1:8765) agar komentar, gift, dan follow penonton masuk otomatis ke antrean host.',
      'Mode 3 (GPU MuseTalk Lokal / LAN): Sambungkan tab Bridge ke server MuseTalk Python Anda (http://127.0.0.1:8000) untuk rendering video MP4 atau streaming lip-sync wajah fotorealistik.',
    ],
    tip: 'Jika baru pertama kali mencoba, langsung buka tab Live Host dan uji fitur Simulasi Komentar atau kirim pesan manual di panel kanan.',
  },
  {
    number: '02',
    category: 'AVATAR_VOICE',
    title: 'Pilih 14 Karakter Virtual & Clean Stage OBS',
    subtitle: 'Tangkap panggung avatar langsung ke OBS Studio atau TikTok Live Studio',
    bullets: [
      'Tersedia 14 karakter eksklusif: Mochi (Kucing), Lulu (Kelinci), Kero (Kodok), Boba (Panda), Dino, Cici (Beruang), Mimi (Rubah), Robo (Robot LED), Piko (Alien), Koko (Bebek), Milo (Kocak), Nova (Cyber), Sora (Idol), dan Raka (Gamer).',
      'Atau unggah foto wajah Anda sendiri melalui tombol Unggah Foto Avatar di toolbar panggung.',
      'Klik tombol Clean Stage (F11) untuk membuka panggung avatar layar penuh dengan subtitle siaran, siap ditangkap memakai Window Capture di OBS Studio atau TikTok Live Studio.',
    ],
    tip: 'Gunakan tombol gestur cepat (Sapa, Mengangguk, Mikir, Girang, Menguap) saat membaca komentar penonton agar avatar terlihat lebih hidup.',
  },
  {
    number: '03',
    category: 'AVATAR_VOICE',
    title: 'Atur Otak AI Host & 24 Suara Gemini Neural',
    subtitle: 'Sesuaikan katalog produk, harga, gaya bicara, dan karakter suara host',
    bullets: [
      'Di tab Live Host, aktifkan sakelar Jawab Otomatis AI dan Bacakan Suara TTS.',
      'Isi kotak Persona Host & Info Produk dengan daftar barang, harga, ukuran, dan promo toko Anda.',
      'Pilih mode Suara AI Natural (Gemini 3.8 Neural TTS dengan 24 suara cewek/cowok + 8 gaya emosi) atau Suara Windows Offline (Web Speech API) tanpa kuota.',
    ],
    codeLabel: 'Contoh Persona Siap Pakai',
    codeSnippet: SAMPLE_PERSONA_TEMPLATE,
    tip: 'Gunakan tombol Test Suara di panel pemilihan suara untuk mendengar intonasi masing-masing karakter sebelum mulai live.',
  },
  {
    number: '04',
    category: 'TIKTOK_LIVE',
    title: 'Jalankan TikTok Live Relay di Windows',
    subtitle: 'Sambungkan komentar & gift live TikTok secara real-time ke aplikasi Windows',
    bullets: [
      'Pastikan Python 3.10+ sudah terinstal di Windows Anda.',
      'Unduh Paket Windows (.zip) dari tab Panduan atau tab Bridge, lalu klik ganda scripts\\start-tiktok-relay.bat.',
      'Masukkan @username akun TikTok yang sedang siaran live. Relay akan aktif di ws://127.0.0.1:8765.',
      'Kembali ke tab Live Host dan klik Hubungkan Relay untuk mulai menerima komentar secara otomatis.',
    ],
    codeLabel: 'tiktok_relay.py (Windows WebSocket Relay)',
    codeSnippet: SAMPLE_PYTHON_RELAY,
  },
  {
    number: '05',
    category: 'PC_GPU',
    title: 'Koneksi ke Server GPU MuseTalk Lokal',
    subtitle: 'Gunakan http://127.0.0.1:8000 (bukan 10.0.2.2) untuk berjalan native di Windows',
    bullets: [
      'Buka tab Bridge dan pastikan Base URL mengarah ke server lokal Windows Anda (misalnya http://127.0.0.1:8000 atau IP LAN GPU server).',
      'Klik Uji Koneksi untuk mengecek status GPU, nama VGA, dan penggunaan VRAM secara real-time.',
      'Buka tab Studio untuk melakukan Batch Render (unggah foto/avatar + rekam mikrofon WAV atau file audio -> MP4) atau Live WebSocket (/ws/stream).',
    ],
    tip: 'Semua permintaan HTTP ke server MuseTalk diproksi oleh backend lokal Node/Express agar bebas masalah CORS di browser maupun Electron.',
  },
  {
    number: '06',
    category: 'WINDOWS_EXE',
    title: 'Build Menjadi Installer Windows (.exe)',
    subtitle: 'Kemas aplikasi ini menjadi MuseTalk Bridge Setup.exe dengan Electron',
    bullets: [
      'Unduh Paket Windows (.zip) atau buka folder proyek di Windows Explorer (pastikan Node.js 20+ sudah terinstal).',
      'Klik ganda file scripts\\build-windows.bat.',
      'Script akan otomatis menginstal Electron & Electron Builder, mem-build frontend Vite, lalu menghasilkan installer NSIS dan versi Portable .exe di folder release\\.',
    ],
    codeLabel: 'Perintah Build Manual di PowerShell / CMD',
    codeSnippet: `npm install\nnpm install --save-dev electron electron-builder\nnpm run build\nnpx electron-builder --win --config electron-builder.yml`,
  },
  {
    number: '07',
    category: 'TROUBLESHOOT',
    title: 'Solusi Masalah Umum di Windows',
    subtitle: 'Cek mikrofon, firewall lokal, dan koneksi WebSocket',
    bullets: [
      'Mikrofon tidak terdeteksi: Pastikan Windows Privacy > Microphone mengizinkan aplikasi desktop/browser mengakses mikrofon.',
      'Server MuseTalk tidak merespons: Pastikan proses Python FastAPI/Uvicorn MuseTalk berjalan di port 8000 dan tidak diblokir Windows Defender Firewall.',
      'Suara TTS tidak keluar: Cek perangkat output default di Windows Sound Mixer dan pastikan mode Suara AI Natural atau Suara Windows Offline aktif.',
    ],
  },
];
