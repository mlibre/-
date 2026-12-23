/**
 * Client-side narrator audio manager with offline-first playback and
 * selectable voice packs:
 * - 'elevenlabs' (default): 11/11 chapters bundled offline in ./audio/<storyId>/elevenlabs/<id>.mp3
 * - 'gemini': 9/11 chapters bundled offline in ./audio/<storyId>/gemini/<id>.mp3
 *   (falls back to server-side /api/narrate/:chapterId only for unbundled chapters).
 */

export type NarratorStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type VoiceId = 'elevenlabs' | 'gemini';

export interface VoiceOption {
  id: VoiceId;
  labelFa: string;
  descriptionFa: string;
  offlineCountFa: string;
  bundledChapters: Set<string>;
}

const STORAGE_KEY = 'prophets_narrator_voice';

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'elevenlabs',
    labelFa: 'صدای گرم راوی (ElevenLabs)',
    descriptionFa: 'گویندهٔ یکدست و آرام برای همهٔ فصل‌ها',
    offlineCountFa: '۱۱ از ۱۱ فصل کاملاً آفلاین',
    bundledChapters: new Set(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11']),
  },
  {
    id: 'gemini',
    labelFa: 'صدای گویندهٔ فارسی (Gemini)',
    descriptionFa: 'نسخهٔ اولیه با لحن قصه‌گوی ملایم',
    offlineCountFa: '۹ از ۱۱ فصل آفلاین (فصل ۱۰ و ۱۱ ناقص)',
    bundledChapters: new Set(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']),
  },
];

export const DEFAULT_VOICE_ID: VoiceId = 'elevenlabs';

export function getSavedVoiceId(): VoiceId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'elevenlabs' || raw === 'gemini') return raw;
  } catch {
    // Ignore storage errors (private mode, restricted WebView)
  }
  return DEFAULT_VOICE_ID;
}

export function saveVoiceId(voice: VoiceId): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, voice);
  } catch {
    // Ignore storage errors
  }
}

export function getVoiceOption(voice: VoiceId): VoiceOption {
  return VOICE_OPTIONS.find((v) => v.id === voice) ?? VOICE_OPTIONS[0];
}

export interface NarratorCallbacks {
  onStatusChange?: (status: NarratorStatus, error?: string) => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}

export class StorybookNarrator {
  private audio: HTMLAudioElement;
  private storyId: string;
  private voiceId: VoiceId;
  private urlCache = new Map<string, string>();
  private blobUrls = new Set<string>();
  private fetchInFlight = new Map<string, Promise<string>>();
  private activeChapterId: string | null = null;
  private muted = false;
  private status: NarratorStatus = 'idle';
  private callbacks: NarratorCallbacks;
  private disposed = false;

  constructor(callbacks: NarratorCallbacks = {}, storyId = 'isa', voiceId: VoiceId = DEFAULT_VOICE_ID) {
    this.callbacks = callbacks;
    this.storyId = storyId;
    this.voiceId = voiceId;
    this.audio = new Audio();
    this.audio.preload = 'auto';

    this.audio.addEventListener('timeupdate', () => {
      if (this.disposed) return;
      const dur = Number.isFinite(this.audio.duration) && this.audio.duration > 0 ? this.audio.duration : 0;
      this.callbacks.onProgress?.(this.audio.currentTime || 0, dur);
    });

    this.audio.addEventListener('ended', () => {
      if (this.disposed) return;
      this.setStatus('idle');
      this.callbacks.onEnded?.();
    });

    this.audio.addEventListener('playing', () => {
      if (this.disposed) return;
      this.setStatus('playing');
    });

    this.audio.addEventListener('pause', () => {
      if (this.disposed) return;
      if (this.status === 'playing') {
        this.setStatus('paused');
      }
    });

    this.audio.addEventListener('error', () => {
      if (this.disposed) return;
      this.setStatus('error', 'خطا در پخش صدای گوینده');
    });
  }

  private setStatus(next: NarratorStatus, error?: string): void {
    this.status = next;
    this.callbacks.onStatusChange?.(next, error);
  }

  private cacheKey(chapterId: string): string {
    return `${this.voiceId}:${chapterId}`;
  }

  setVoice(voiceId: VoiceId): void {
    if (this.voiceId === voiceId) return;
    this.voiceId = voiceId;
    this.audio.pause();
    this.audio.src = '';
    this.activeChapterId = null;
    this.setStatus('idle');
  }

  private async tryLoadOffline(chapterId: string, voice: VoiceId): Promise<string | null> {
    const option = getVoiceOption(voice);
    if (!option.bundledChapters.has(chapterId)) {
      return null;
    }
    const localUrl = `./audio/${encodeURIComponent(this.storyId)}/${encodeURIComponent(voice)}/${encodeURIComponent(chapterId)}.mp3`;
    try {
      const res = await fetch(localUrl);
      if (!res.ok) return null;
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/html')) return null;
      const blob = await res.blob();
      if (blob.size < 1000) return null;
      const objUrl = URL.createObjectURL(blob);
      this.blobUrls.add(objUrl);
      return objUrl;
    } catch {
      return null;
    }
  }

  async ensureLoaded(chapterId: string): Promise<string> {
    const voice = this.voiceId;
    const key = this.cacheKey(chapterId);
    const cached = this.urlCache.get(key);
    if (cached) return cached;

    const pending = this.fetchInFlight.get(key);
    if (pending) return pending;

    const promise = (async () => {
      // 1. Offline bundled MP3 for the selected voice pack
      const offlineUrl = await this.tryLoadOffline(chapterId, voice);
      if (offlineUrl) {
        this.urlCache.set(key, offlineUrl);
        return offlineUrl;
      }

      // 2. Fallback to dev/server Gemini TTS route only when Gemini voice lacks a bundled chapter
      if (voice === 'gemini') {
        const res = await fetch(`/api/narrate/${encodeURIComponent(chapterId)}?v=5`);
        if (res.ok) {
          const blob = await res.blob();
          const objUrl = URL.createObjectURL(blob);
          this.blobUrls.add(objUrl);
          this.urlCache.set(key, objUrl);
          return objUrl;
        }
      }

      throw new Error('فایل صوتی این فصل برای گویندهٔ انتخاب‌شده هنوز ذخیره نشده است.');
    })();

    this.fetchInFlight.set(key, promise);
    try {
      return await promise;
    } finally {
      this.fetchInFlight.delete(key);
    }
  }

  preload(chapterId: string): void {
    const key = this.cacheKey(chapterId);
    if (this.urlCache.has(key) || this.fetchInFlight.has(key)) return;
    void this.ensureLoaded(chapterId).catch(() => {
      // Silent background preload failure; handled when chapter plays
    });
  }

  async playChapter(chapterId: string, startAtSec = 0): Promise<void> {
    if (this.disposed) return;
    this.activeChapterId = chapterId;
    this.setStatus('loading');

    try {
      const url = await this.ensureLoaded(chapterId);
      if (this.disposed || this.activeChapterId !== chapterId) return;

      if (this.audio.src !== url) {
        this.audio.src = url;
      }
      this.audio.muted = this.muted;
      this.audio.currentTime = Math.max(0, startAtSec);
      await this.audio.play();
    } catch (err) {
      if (this.disposed || this.activeChapterId !== chapterId) return;
      const message = err instanceof Error ? err.message : 'خطا در دریافت صدای گوینده';
      this.setStatus('error', message);
    }
  }

  pause(): void {
    if (this.disposed) return;
    this.audio.pause();
    if (this.status === 'loading') {
      this.setStatus('paused');
    }
  }

  resume(): void {
    if (this.disposed) return;
    if (!this.audio.src && this.activeChapterId) {
      void this.playChapter(this.activeChapterId, 0);
      return;
    }
    this.audio.muted = this.muted;
    void this.audio.play().catch(() => {
      this.setStatus('paused');
    });
  }

  stop(): void {
    if (this.disposed) return;
    this.audio.pause();
    this.audio.currentTime = 0;
    this.activeChapterId = null;
    this.setStatus('idle');
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.audio.muted = muted;
  }

  getCurrentTime(): number {
    return this.audio.currentTime || 0;
  }

  getDuration(): number {
    return Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
  }

  dispose(): void {
    this.disposed = true;
    this.audio.pause();
    this.audio.src = '';
    for (const url of this.blobUrls) {
      URL.revokeObjectURL(url);
    }
    this.blobUrls.clear();
    this.urlCache.clear();
  }
}
