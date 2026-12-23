import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Fetches any missing chapter MP3s from the local dev server (/api/narrate/:id)
 * and compresses them into public/audio/isa/<id>.mp3 using ffmpeg so the APK
 * works 100% offline. Existing MP3s are never overwritten.
 */
const BASE_URL = process.env.TTS_SERVER_URL || 'http://localhost:3000';
const OUT_DIR = path.resolve('public/audio/isa/gemini');
const ALL_CHAPTERS = ['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11'];

fs.mkdirSync(OUT_DIR, { recursive: true });

for (const id of ALL_CHAPTERS) {
  const mp3Path = path.join(OUT_DIR, `${id}.mp3`);
  if (fs.existsSync(mp3Path) && fs.statSync(mp3Path).size > 1000) {
    console.log(`[skip] ${id}.mp3 already exists`);
    continue;
  }

  console.log(`[fetch] ${id} from ${BASE_URL}/api/narrate/${id} ...`);
  const res = await fetch(`${BASE_URL}/api/narrate/${id}`);
  if (!res.ok) {
    const body = await res.text();
    console.error(`[error] ${id} returned HTTP ${res.status}: ${body}`);
    process.exit(1);
  }

  const tmpWav = path.join('/tmp', `offline_${id}.wav`);
  fs.writeFileSync(tmpWav, Buffer.from(await res.arrayBuffer()));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmpWav, '-ac', '1', '-ar', '24000', '-b:a', '64k', mp3Path]);
  fs.unlinkSync(tmpWav);
  console.log(`[done] saved ${mp3Path} (${Math.round(fs.statSync(mp3Path).size / 1024)} KB)`);
}

console.log('All chapter audio files are ready for offline packaging!');
