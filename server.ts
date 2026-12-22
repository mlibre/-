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

// Dedicated module-scope Gemini audio client (v1beta required for gemini-3.8-flash-lite-tts).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const memoryCache = new Map<string, Buffer>();
const inFlight = new Map<string, Promise<Buffer>>();

function ensureCacheDir(): void {
  if (!fs.existsSync(CACHE_DIR)) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
  }
}

async function generateNarrationWav(chapterId: string, text: string): Promise<Buffer> {
  const cached = memoryCache.get(chapterId);
  if (cached) return cached;

  ensureCacheDir();
  const diskPath = path.join(CACHE_DIR, `${chapterId}.wav`);
  if (fs.existsSync(diskPath)) {
    const buf = fs.readFileSync(diskPath);
    if (buf.length > 44) {
      memoryCache.set(chapterId, buf);
      return buf;
    }
  }

  const pending = inFlight.get(chapterId);
  if (pending) return pending;

  const task = (async () => {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is not configured on the server.');
    }

    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style:
                'Warm, gentle, affectionate Persian children\'s storybook film narrator; calm unhurried pacing with soft wonder, emotional warmth, and clear natural Persian and Arabic Qur\'anic pronunciation.',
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
    memoryCache.set(chapterId, wavBuffer);
    try {
      fs.writeFileSync(diskPath, wavBuffer);
    } catch {
      // Non-fatal if cache dir is read-only
    }
    return wavBuffer;
  })();

  inFlight.set(chapterId, task);
  try {
    return await task;
  } finally {
    inFlight.delete(chapterId);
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

    try {
      const wav = await generateNarrationWav(chapter.id, chapter.narrationFa);
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wav.length));
      res.setHeader('Cache-Control', 'public, max-age=86400');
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
      server: { middlewareMode: true },
      appType: 'spa',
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
