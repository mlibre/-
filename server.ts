import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';
import { CHAPTERS } from './src/story/chapters.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const CACHE_DIR = path.resolve(__dirname, '.cache/tts');
const TTS_CACHE_VERSION = 'v3-connected-story';

// Lazily created only when an unbundled chapter requests server-side TTS,
// so offline startup never prints missing API key warnings.
let audioAi: GoogleGenAI | null = null;
function getAudioAi(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!audioAi) {
    audioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return audioAi;
}

const memoryCache = new Map<string, Buffer>();
const inFlight = new Map<string, Promise<Buffer>>();

function ensureCacheDir(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

async function generateNarrationWav(chapterId: string, text: string): Promise<Buffer> {
  const cacheKey = `${TTS_CACHE_VERSION}_${chapterId}`;
  const cached = memoryCache.get(cacheKey);
  if (cached) return cached;

  ensureCacheDir();
  const diskPath = path.join(CACHE_DIR, `${cacheKey}.wav`);
  if (fs.existsSync(diskPath)) {
    const buf = fs.readFileSync(diskPath);
    if (buf.length > 44) {
      memoryCache.set(cacheKey, buf);
      return buf;
    }
  }

  const pending = inFlight.get(cacheKey);
  if (pending) return pending;

  const task = (async () => {
    const interaction = await getAudioAi().interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style:
                'Warm, gentle, affectionate standard Iranian Persian (Tehran, Iran accent — NOT Dari, Afghan, or Tajik accent) children\'s storybook film narrator; calm unhurried pacing with soft wonder and emotional warmth. Strictly follow EVERY Persian and Arabic diacritic (harakat: fatha, kasra, damma, shadda, sukun) exactly as written—do not guess alternate pronunciations.',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: 'fa-IR',
            voice: 'Zephyr',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error('TTS interaction returned no audio data.');
    }

    const wavBuffer = Buffer.from(audio.data, 'base64');
    memoryCache.set(cacheKey, wavBuffer);
    try {
      fs.writeFileSync(diskPath, wavBuffer);
    } catch {
      // Non-fatal if cache dir is read-only
    }
    return wavBuffer;
  })();

  inFlight.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlight.delete(cacheKey);
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  // Streams or returns cached Persian TTS WAV narration for a validated chapter ID.
  app.get('/api/narrate/:chapterId', async (req, res) => {
    const chapterId = String(req.params.chapterId || '').trim();
    const chapter = CHAPTERS.find((c) => c.id === chapterId);
    if (!chapter) {
      res.status(404).json({ error: 'Unknown chapter ID.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY?.trim()) {
      res.status(503).json({
        error: 'فایل صوتی این فصل به‌صورت آفلاین ذخیره نشده و کلید Gemini روی سرور تنظیم نشده است.',
      });
      return;
    }

    try {
      const wav = await generateNarrationWav(chapter.id, chapter.narrationTtsFa);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wav.length));
      res.setHeader('Cache-Control', 'no-cache');
      res.send(wav);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate narration.';
      console.error(`[TTS] Error generating ${chapterId}:`, message);
      res.status(502).json({ error: message });
    }
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });

    // Vite 8's @vite/client still calls transport.connect(...) unconditionally
    // even when hmr/ws are disabled, which fails behind HTTPS reverse proxies
    // where standalone port 24678 is unreachable. Keep all real Vite client
    // exports intact (updateStyle, removeStyle, createHotContext, ErrorOverlay)
    // and only disable the auto-connect call.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result?.code) {
          next();
          return;
        }
        const patched = result.code.replace(
          'transport.connect(createHMRHandler(handleMessage));',
          '/* HMR WebSocket disabled in middleware mode */',
        );
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Storybook Film] Server running on http://localhost:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});
