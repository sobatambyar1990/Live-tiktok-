import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import JSZip from 'jszip';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Primary Gemini text client
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS (speechMetadata & speechConfig)
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 60 * 1024 * 1024, // 60 MB max for avatar/audio uploads
  },
});

function isTransientError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  if (/\b(400|401|403)\b/.test(msg)) return false;
  return (
    /\b(429|503|504)\b/.test(msg) ||
    msg.includes('unavailable') ||
    msg.includes('overloaded') ||
    msg.includes('high demand') ||
    msg.includes('resource_exhausted') ||
    msg.includes('resource exhausted') ||
    msg.includes('quota') ||
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('deadline exceeded') ||
    msg.includes('timeout')
  );
}

function buildBridgeHeaders(authToken?: string): Record<string, string> {
  const headers: Record<string, string> = {};
  if (authToken && authToken.trim().length > 0) {
    headers['Authorization'] = `Bearer ${authToken.trim()}`;
  }
  return headers;
}

function normalizeUrl(baseUrl: string, subPath: string): string {
  const cleanBase = baseUrl.trim().replace(/\/+$/, '');
  const cleanPath = subPath.trim().startsWith('/') ? subPath.trim() : `/${subPath.trim()}`;
  return `${cleanBase}${cleanPath}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  // 1. Gemini AI Live Host Reply Endpoint
  app.post('/api/ai/reply', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di Secrets / environment server.',
      });
      return;
    }

    const { event, personaPrompt, recentHistory } = req.body as {
      event?: {
        type?: string;
        nickname?: string;
        username?: string;
        content?: string;
      };
      personaPrompt?: string;
      recentHistory?: string[];
    };

    if (!event || !event.content) {
      res.status(400).json({ error: 'Payload event atau konten komentar tidak lengkap.' });
      return;
    }

    const safeInstruction =
      personaPrompt && personaPrompt.trim().length > 0
        ? personaPrompt.trim()
        : 'Kamu adalah teman ngobrol AI yang hangat, empatik, dan serba bisa dalam bahasa Indonesia. Dengarkan curhatan, ceritakan kisah, atau jawab pertanyaan apa saja dengan bahasa lisan yang natural dan nyaman didengar.';

    const systemInstruction = `${safeInstruction}

Aturan gaya bicara natural (untuk langsung diucapkan dengan suara):
- Gunakan bahasa Indonesia lisan sehari-hari yang akrab, luwes, hangat, dan manusiawi.
- Sisipkan tanda koma atau titik-titik (...) seperlunya supaya intonasi dan jeda napas terasa alami saat dibacakan.
- Dilarang memakai emoji, markdown, tanda bintang, simbol bullet, atau singkatan aneh yang sulit dibaca suara.
- Jawab secukupnya secara natural (2 sampai 4 kalimat yang mengalir enak didengar; boleh sedikit lebih panjang jika user meminta cerita).`;

    const eventType = String(event.type || 'CHAT').toUpperCase();
    const actionMap: Record<string, string> = {
      CHAT: 'obrolan langsung',
      COMMENT: 'komentar',
      GIFT: 'gift',
      FOLLOW: 'follow',
      LIKE: 'like',
    };
    const actionLabel = actionMap[eventType] || 'pesan';

    const historyLines = Array.isArray(recentHistory) ? recentHistory.slice(-6) : [];
    const historySnippet =
      historyLines.length > 0 ? `Konteks percakapan sebelumnya:\n${historyLines.join('\n')}\n\n` : '';

    const prompt =
      eventType === 'CHAT'
        ? `${historySnippet}Pengguna (${event.nickname || 'Teman'}) berkata:\n"${event.content}"\n\nBerikan balasan lisan yang natural, hangat, dan nyambung:`
        : `${historySnippet}Ada ${actionLabel} baru di siaran langsung:\nPenonton: ${event.nickname || 'Penonton'} (@${event.username || 'viewer'})\nIsi: "${event.content}"\nBerikan balasan suara host yang langsung diucapkan:`;

    const tryGenerate = async (model: string, level: ThinkingLevel) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: level },
          maxOutputTokens: 2048,
        },
      });
      return (response.text ?? '').trim();
    };

    try {
      let reply = '';
      let modelUsed = 'gemini-4-hydrogen';
      try {
        reply = await tryGenerate('gemini-4-hydrogen', ThinkingLevel.LOW);
      } catch (primaryErr) {
        if (!isTransientError(primaryErr)) {
          throw primaryErr;
        }
        modelUsed = 'gemini-3.1-flash-lite';
        reply = await tryGenerate('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
      }

      if (!reply) {
        res.status(502).json({ error: 'Gemini mengembalikan balasan kosong.' });
        return;
      }

      res.json({ reply, modelUsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menghasilkan balasan AI.';
      res.status(500).json({ error: message });
    }
  });

  // 1b. Gemini Audio Transcription Endpoint (for Voice Chat / Curhat via Mic)
  app.post('/api/ai/transcribe', upload.single('audio'), async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di Secrets / environment server.',
      });
      return;
    }

    const file = req.file;
    if (!file || !file.buffer || file.buffer.length === 0) {
      res.status(400).json({ error: 'File audio tidak ditemukan.' });
      return;
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: file.mimetype || 'audio/wav',
                data: file.buffer.toString('base64'),
              },
            },
            {
              text: 'Transkripsikan ucapan dalam audio ini secara akurat dalam bahasa Indonesia tanpa tambahan komentar lain.',
            },
          ],
        },
      });
      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(422).json({ error: 'Suara tidak terdengar jelas. Coba rekam ulang.' });
        return;
      }
      res.json({ text });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal mentranskripsikan suara.';
      res.status(500).json({ error: message });
    }
  });

  // 1c. Gemini Auto-Pilot Monologue Endpoint (Unattended "Anti-Sepi" Live Host)
  app.post('/api/ai/autopilot', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di Secrets / environment server.',
      });
      return;
    }

    const { personaPrompt, topics, recentMonologues, modePreset } = req.body as {
      personaPrompt?: string;
      topics?: string;
      recentMonologues?: string[];
      modePreset?: string;
    };

    const safeInstruction =
      personaPrompt && personaPrompt.trim().length > 0
        ? personaPrompt.trim()
        : 'Kamu adalah host siaran langsung AI yang hangat, natural, dan menghibur dalam bahasa Indonesia.';

    const systemInstruction = `${safeInstruction}

Tugasmu saat ini adalah mengisi jeda siaran langsung secara otomatis (auto-pilot) ketika belum ada komentar baru dari penonton, agar suasana live tetap hidup dan enak didengar.

Aturan penting:
- Gunakan bahasa Indonesia lisan yang santai, natural, dan mengalir seperti sedang live betulan.
- Dilarang memakai emoji, markdown, tanda bintang, atau daftar poin.
- Jangan mengulang topik atau kalimat yang sudah diucapkan baru-baru ini.
- Panjang 2 sampai 4 kalimat yang nyaman langsung diucapkan dengan suara.`;

    const recentList = Array.isArray(recentMonologues) ? recentMonologues.slice(-6) : [];
    const recentBlock =
      recentList.length > 0
        ? `Ucapan terakhir yang BARU SAJA dibacakan (jangan diulang):\n${recentList.map((m, i) => `${i + 1}. ${m}`).join('\n')}\n\n`
        : '';

    const topicBlock =
      topics && topics.trim().length > 0
        ? `Daftar topik/catatan yang boleh dibahas bergantian:\n${topics.trim()}\n\n`
        : '';

    const prompt = `${recentBlock}${topicBlock}Mode aktif: ${modePreset || 'CHAT_CURHAT'}.
Berikan satu segmen sapaan, cerita ringan, pertanyaan pancingan ke penonton, atau bahasan menarik yang langsung bisa diucapkan sekarang:`;

    const tryGenerate = async (model: string, level: ThinkingLevel) => {
      const response = await ai.models.generateContent({
        model,
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: level },
          maxOutputTokens: 2048,
        },
      });
      return (response.text ?? '').trim();
    };

    try {
      let text = '';
      let modelUsed = 'gemini-4-hydrogen';
      try {
        text = await tryGenerate('gemini-4-hydrogen', ThinkingLevel.LOW);
      } catch (primaryErr) {
        if (!isTransientError(primaryErr)) {
          throw primaryErr;
        }
        modelUsed = 'gemini-3.1-flash-lite';
        text = await tryGenerate('gemini-3.1-flash-lite', ThinkingLevel.MINIMAL);
      }

      if (!text) {
        res.status(502).json({ error: 'Gemini tidak mengembalikan monolog auto-pilot.' });
        return;
      }

      res.json({ text, modelUsed });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal membuat monolog auto-pilot.';
      res.status(500).json({ error: message });
    }
  });

  // 2. Gemini Neural Speech Synthesizer (TTS) Endpoint
  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di Secrets / environment server.',
      });
      return;
    }

    const { text, voiceName, stylePrompt } = req.body as {
      text?: string;
      voiceName?: string;
      stylePrompt?: string;
    };

    const cleanText = (text || '').trim();
    if (!cleanText) {
      res.status(400).json({ error: 'Teks suara kosong.' });
      return;
    }

    const chosenVoice = (voiceName || 'Leda').trim();
    const chosenStyle = (stylePrompt || 'warm, natural, expressive Indonesian TikTok live host').trim();

    const synthesizeWithModel = async (model: string) => {
      const response = await ttsAi.models.generateContent({
        model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style: chosenStyle,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: chosenVoice,
              },
            },
          },
        },
      });

      const part = response.candidates?.[0]?.content?.parts?.find(
        (p) => p.inlineData && p.inlineData.data
      );
      const base64Audio = part?.inlineData?.data;
      if (!base64Audio) {
        throw new Error('Gemini TTS tidak mengembalikan data audio.');
      }
      return {
        audioBase64: base64Audio,
        mimeType: part?.inlineData?.mimeType || 'audio/wav',
      };
    };

    try {
      let modelUsed = 'gemini-3.8-flash-tts';
      let result: { audioBase64: string; mimeType: string };
      try {
        result = await synthesizeWithModel('gemini-3.8-flash-tts');
      } catch (primaryErr) {
        if (!isTransientError(primaryErr)) {
          throw primaryErr;
        }
        modelUsed = 'gemini-3.8-flash-lite-tts';
        result = await synthesizeWithModel('gemini-3.8-flash-lite-tts');
      }

      res.json({
        audioBase64: result.audioBase64,
        mimeType: result.mimeType,
        modelUsed,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal sintesis suara Gemini TTS.';
      res.status(500).json({ error: message });
    }
  });

  // 3. MuseTalk Bridge Health Check Proxy (avoids browser CORS to local/LAN Windows GPU servers)
  app.post('/api/bridge/health', async (req: Request, res: Response) => {
    const { baseUrl, healthPath, authToken } = req.body as {
      baseUrl?: string;
      healthPath?: string;
      authToken?: string;
    };

    if (!baseUrl) {
      res.status(400).json({ error: 'Base URL server MuseTalk belum diisi.' });
      return;
    }

    const targetUrl = normalizeUrl(baseUrl, healthPath || '/health');
    const started = Date.now();

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(targetUrl, {
        method: 'GET',
        headers: buildBridgeHeaders(authToken),
        signal: controller.signal,
      });
      clearTimeout(timer);

      const latencyMs = Date.now() - started;
      const rawPayload = await response.text();

      if (!response.ok) {
        res.status(200).json({
          reachable: false,
          status: `HTTP ${response.status}`,
          latencyMs,
          rawPayload,
          errorMessage: `Server merespons status ${response.status}`,
        });
        return;
      }

      let parsed: Record<string, unknown> = {};
      try {
        parsed = JSON.parse(rawPayload) as Record<string, unknown>;
      } catch {
        parsed = {};
      }

      res.json({
        reachable: true,
        status: String(parsed.status || 'healthy'),
        model: parsed.model ? String(parsed.model) : undefined,
        gpuName: parsed.gpu ? String(parsed.gpu) : parsed.gpu_name ? String(parsed.gpu_name) : undefined,
        vramUsedMb: typeof parsed.vram_used_mb === 'number' ? parsed.vram_used_mb : undefined,
        vramTotalMb: typeof parsed.vram_total_mb === 'number' ? parsed.vram_total_mb : undefined,
        latencyMs,
        rawPayload,
      });
    } catch (err) {
      const latencyMs = Date.now() - started;
      const msg = err instanceof Error ? err.message : 'Koneksi gagal';
      res.json({
        reachable: false,
        status: 'Unreachable',
        latencyMs,
        rawPayload: '',
        errorMessage: `Tidak dapat menjangkau ${targetUrl}: ${msg}`,
      });
    }
  });

  // 4. MuseTalk Avatars Proxy
  app.post('/api/bridge/avatars', async (req: Request, res: Response) => {
    const { baseUrl, avatarsPath, authToken } = req.body as {
      baseUrl?: string;
      avatarsPath?: string;
      authToken?: string;
    };

    if (!baseUrl) {
      res.status(400).json({ error: 'Base URL belum diisi.' });
      return;
    }

    const targetUrl = normalizeUrl(baseUrl, avatarsPath || '/api/v1/avatars');
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 8000);
      const response = await fetch(targetUrl, {
        method: 'GET',
        headers: buildBridgeHeaders(authToken),
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (!response.ok) {
        res.status(response.status).json({ error: `HTTP ${response.status} saat mengambil daftar avatar.` });
        return;
      }

      const data = await response.json();
      const list = Array.isArray(data) ? data : Array.isArray(data?.avatars) ? data.avatars : [];
      res.json({ avatars: list });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengambil daftar avatar';
      res.status(502).json({ error: msg });
    }
  });

  // 5. MuseTalk Batch Synthesize Proxy
  app.post(
    '/api/bridge/synthesize',
    upload.fields([
      { name: 'avatar', maxCount: 1 },
      { name: 'audio', maxCount: 1 },
    ]),
    async (req: Request, res: Response) => {
      const body = req.body as Record<string, string>;
      const baseUrl = body.baseUrl;
      const synthesizePath = body.synthesizePath || '/api/v1/synthesize';
      const authToken = body.authToken;

      if (!baseUrl) {
        res.status(400).json({ error: 'Bridge Base URL wajib diisi.' });
        return;
      }

      const targetUrl = normalizeUrl(baseUrl, synthesizePath);
      const started = Date.now();

      try {
        const form = new FormData();
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;

        if (files?.avatar?.[0]) {
          const av = files.avatar[0];
          const bytes = new Uint8Array(av.buffer);
          form.append('avatar', new Blob([bytes], { type: av.mimetype }), av.originalname);
        }
        if (files?.audio?.[0]) {
          const au = files.audio[0];
          const bytes = new Uint8Array(au.buffer);
          form.append('audio', new Blob([bytes], { type: au.mimetype }), au.originalname);
        }

        const forwardKeys = [
          'avatar_id',
          'tts_text',
          'fps',
          'bbox_shift',
          'batch_size',
          'extra_margin',
          'parsing_mode',
        ];
        for (const key of forwardKeys) {
          if (body[key] !== undefined && body[key] !== '') {
            form.append(key, body[key]);
          }
        }

        const response = await fetch(targetUrl, {
          method: 'POST',
          headers: buildBridgeHeaders(authToken),
          body: form,
        });

        const latencyMs = Date.now() - started;
        const contentType = response.headers.get('content-type') || '';

        if (!response.ok) {
          const errText = await response.text();
          res.status(response.status).json({
            success: false,
            latencyMs,
            errorMessage: errText || `Server mengembalikan HTTP ${response.status}`,
          });
          return;
        }

        if (contentType.includes('video/') || contentType.includes('application/octet-stream')) {
          const arrayBuf = await response.arrayBuffer();
          const b64 = Buffer.from(arrayBuf).toString('base64');
          res.json({
            success: true,
            latencyMs,
            videoDataUrl: `data:${contentType.split(';')[0] || 'video/mp4'};base64,${b64}`,
          });
          return;
        }

        const json = (await response.json()) as Record<string, unknown>;
        res.json({
          success: true,
          latencyMs,
          remoteJobId: json.job_id ? String(json.job_id) : json.id ? String(json.id) : undefined,
          videoUrl: json.video_url ? String(json.video_url) : json.result_url ? String(json.result_url) : undefined,
          status: json.status ? String(json.status) : 'QUEUED',
        });
      } catch (err) {
        const latencyMs = Date.now() - started;
        const msg = err instanceof Error ? err.message : 'Gagal mengirim batch render ke server MuseTalk';
        res.status(502).json({
          success: false,
          latencyMs,
          errorMessage: msg,
        });
      }
    }
  );

  // 6. MuseTalk Job Poll Proxy
  app.post('/api/bridge/job-status', async (req: Request, res: Response) => {
    const { baseUrl, jobStatusPath, jobId, authToken } = req.body as {
      baseUrl?: string;
      jobStatusPath?: string;
      jobId?: string;
      authToken?: string;
    };

    if (!baseUrl || !jobId) {
      res.status(400).json({ error: 'baseUrl dan jobId diperlukan.' });
      return;
    }

    const tpl = (jobStatusPath || '/api/v1/jobs/{job_id}').replace('{job_id}', encodeURIComponent(jobId));
    const targetUrl = normalizeUrl(baseUrl, tpl);

    try {
      const response = await fetch(targetUrl, {
        method: 'GET',
        headers: buildBridgeHeaders(authToken),
      });
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok) {
        res.status(response.status).json({ error: `HTTP ${response.status}` });
        return;
      }
      if (contentType.includes('video/')) {
        const arrayBuf = await response.arrayBuffer();
        const b64 = Buffer.from(arrayBuf).toString('base64');
        res.json({
          status: 'COMPLETED',
          videoDataUrl: `data:video/mp4;base64,${b64}`,
        });
        return;
      }
      const data = (await response.json()) as Record<string, unknown>;
      res.json(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal memeriksa status job';
      res.status(502).json({ error: msg });
    }
  });

  // 7. Download Windows Desktop Electron + Relay Kit ZIP
  app.get('/api/windows/download-kit', async (_req: Request, res: Response) => {
    try {
      const zip = new JSZip();
      const filesToInclude = [
        'electron/main.cjs',
        'electron/preload.cjs',
        'electron-builder.yml',
        'scripts/build-windows.bat',
        'scripts/start-tiktok-relay.bat',
        'scripts/tiktok_relay.py',
        'WINDOWS_BUILD_GUIDE.md',
      ];

      for (const relPath of filesToInclude) {
        const fullPath = path.resolve(process.cwd(), relPath);
        if (fs.existsSync(fullPath)) {
          zip.file(relPath, fs.readFileSync(fullPath, 'utf-8'));
        }
      }

      const zipBuffer = await zip.generateAsync({ type: 'nodebuffer' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="musetalk-bridge-windows-kit.zip"');
      res.send(zipBuffer);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal membuat paket Windows';
      res.status(500).json({ error: msg });
    }
  });

  // Mount Vite dev middleware or serve static production build
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MuseTalk Bridge for Windows server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
