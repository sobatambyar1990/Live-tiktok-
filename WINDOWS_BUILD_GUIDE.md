# MuseTalk Bridge for Windows

Versi desktop Windows dari repository **MuseTalk Bridge** (`prakas90/bridge`) dengan dukungan penuh Live Host AI, 14 Karakter Avatar Animasi, 24 Suara Neural Gemini TTS, Studio Render Batch & WebSocket Live, Pengelola Hasil Render, Konfigurasi Bridge Lokal (`127.0.0.1:8000`), Log Telemetri, dan Panduan Penggunaan.

## 1. Menjalankan di Windows (Mode Development)

1. Pastikan **Node.js 20+** sudah terpasang di Windows.
2. Salin `.env.example` menjadi `.env` dan isi `GEMINI_API_KEY`.
3. Jalankan di PowerShell / Command Prompt:
   ```bat
   npm install
   npm run dev
   ```
4. Buka `http://localhost:3000` atau jalankan Electron langsung:
   ```bat
   npm install --save-dev electron
   npx electron electron/main.cjs
   ```

## 2. Mengemas Menjadi Installer `.exe` Windows

Klik ganda **`scripts\build-windows.bat`** di Windows Explorer, atau jalankan:
```bat
npm install
npm install --save-dev electron electron-builder
npm run build
npx electron-builder --win --config electron-builder.yml
```
Hasilnya akan tersimpan di folder `release/`:
- `MuseTalk Bridge Setup 1.0.0.exe` (Installer NSIS dengan shortcut Desktop & Start Menu)
- `MuseTalk Bridge 1.0.0.exe` (Versi Portable tanpa instalasi)

## 3. Menjalankan Relay Komentar TikTok Live di Windows

1. Pastikan **Python 3.10+** terpasang di Windows.
2. Klik ganda **`scripts\start-tiktok-relay.bat`** dan masukkan `@username` akun TikTok yang sedang live.
3. Di aplikasi **MuseTalk Bridge for Windows**, buka tab **Live Host**, isi URL Relay `ws://localhost:8765`, lalu klik **Hubungkan Relay**.

## 4. Menangkap Panggung Avatar ke OBS Studio / TikTok Live Studio

1. Di tab **Live Host**, klik tombol **Clean Stage (F11)** pada toolbar panggung avatar untuk menampilkan avatar layar penuh bersama teks subtitle.
2. Di **OBS Studio** atau **TikTok Live Studio**, tambahkan source **Window Capture** dan pilih jendela **MuseTalk Bridge** (atau gunakan **Browser Source** ke `http://localhost:3000/?stage=clean`).
