/**
 * Client-side narrator audio manager with instant offline-first playback and
 * 3 selectable voice packs (configured in App Settings only):
 * - 'elevenlabs-female' (default): 11/11 chapters bundled offline (updated with بِ fix)
 * - 'elevenlabs': 11/11 chapters bundled offline (male storyteller voice)
 * - 'gemini': 9/11 chapters bundled offline (falls back to /api/narrate/:id for s10/s11)
 *
 * Offline MP3s are assigned directly to HTMLAudioElement.src so playback starts
 * instantaneously from local disk / APK assets without blob-fetching or showing
 * unnecessary loading spinners.
 */

export type NarratorStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';
export type VoiceId = 'elevenlabs-female' | 'elevenlabs' | 'gemini';

export interface VoiceOption {
  id: VoiceId;
  labelFa: string;
  descriptionFa: string;
  offlineCountFa: string;
  bundledChapters: Set<string>;
}

const STORAGE_KEY = 'prophets_narrator_voice';
const ALL_ELEVEN = new Set(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9', 's10', 's11']);
const GEMINI_NINE = new Set(['s1', 's2', 's3', 's4', 's5', 's6', 's7', 's8', 's9']);

export const VOICE_OPTIONS: VoiceOption[] = [
  {
    id: 'elevenlabs-female',
    labelFa: 'صدای خانم راوی (ElevenLabs)',
    descriptionFa: 'گویندهٔ گرم و آرام با اصلاح تلفظ «بِ»',
    offlineCountFa: '۱۱ از ۱۱ فصل کاملاً آفلاین',
    bundledChapters: ALL_ELEVEN,
  },
  {
    id: 'elevenlabs',
    labelFa: 'صدای آقای راوی (ElevenLabs)',
    descriptionFa: 'گویندهٔ مرد با لحن قصه‌گوی ملایم',
    offlineCountFa: '۱۱ از ۱۱ فصل کاملاً آفلاین',
    bundledChapters: ALL_ELEVEN,
  },
  {
    id: 'gemini',
    labelFa: 'صدای گویندهٔ فارسی (Gemini)',
    descriptionFa: 'نسخهٔ اولیه با لحن قصه‌گوی ملایم',
    offlineCountFa: '۹ از ۱۱ فصل آفلاین (فصل ۱۰ و ۱۱ ناقص)',
    bundledChapters: GEMINI_NINE,
  },
];

export const DEFAULT_VOICE_ID: VoiceId = 'elevenlabs-female';

export function getSavedVoiceId(): VoiceId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === 'elevenlabs-female' || raw === 'elevenlabs' || raw === 'gemini') {
      return raw;
    }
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
  private activeChapterId: string | null = null;
  private activeSourceKey: string | null = null;
  private muted = false;
  private status: NarratorStatus = 'idle';
  private loadingTimer: number | null = null;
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

    this.audio.addEventListener('loadedmetadata', () => {
      if (this.disposed) return;
      const dur = Number.isFinite(this.audio.duration) && this.audio.duration > 0 ? this.audio.duration : 0;
      if (dur > 0) {
        this.callbacks.onProgress?.(this.audio.currentTime || 0, dur);
      }
    });

    this.audio.addEventListener('ended', () => {
      if (this.disposed) return;
      this.clearLoadingTimer();
      this.setStatus('idle');
      this.callbacks.onEnded?.();
    });

    this.audio.addEventListener('playing', () => {
      if (this.disposed) return;
      this.clearLoadingTimer();
      this.setStatus('playing');
    });

    this.audio.addEventListener('pause', () => {
      if (this.disposed) return;
      this.clearLoadingTimer();
      if (this.status === 'playing') {
        this.setStatus('paused');
      }
    });

    this.audio.addEventListener('error', () => {
      if (this.disposed) return;
      // Ignore empty src reset errors when stopping/switching
      if (!this.activeChapterId) return;
      this.clearLoadingTimer();
      this.setStatus('error', 'خطا در پخش فایل صوتی این فصل');
    });
  }

  private clearLoadingTimer(): void {
    if (this.loadingTimer !== null) {
      window.clearTimeout(this.loadingTimer);
      this.loadingTimer = null;
    }
  }

  private setStatus(next: NarratorStatus, error?: string): void {
    this.status = next;
    this.callbacks.onStatusChange?.(next, error);
  }

  private getChapterSource(chapterId: string, voice: VoiceId): { url: string; offline: boolean } | null {
    const option = getVoiceOption(voice);
    if (option.bundledChapters.has(chapterId)) {
      return {
        url: `./audio/${encodeURIComponent(this.storyId)}/${encodeURIComponent(voice)}/${encodeURIComponent(chapterId)}.mp3`,
        offline: true,
      };
    }
    if (voice === 'gemini') {
      return {
        url: `/api/narrate/${encodeURIComponent(chapterId)}?v=6`,
        offline: false,
      };
    }
    return null;
  }

  setVoice(voiceId: VoiceId): void {
    if (this.voiceId === voiceId) return;
    this.voiceId = voiceId;
    this.stop();
    this.activeSourceKey = null;
  }

  preload(chapterId: string): void {
    const src = this.getChapterSource(chapterId, this.voiceId);
    if (!src || !src.offline) return;
    // Light browser cache warm for the next offline MP3 without blocking active playback
    const link = new Audio();
    link.preload = 'auto';
    link.src = src.url;
  }

  async playChapter(chapterId: string, startAtSec = 0): Promise<void> {
    if (this.disposed) return;
    this.clearLoadingTimer();
    this.activeChapterId = chapterId;

    const src = this.getChapterSource(chapterId, this.voiceId);
    if (!src) {
      this.setStatus('error', 'فایل صوتی این فصل برای گویندهٔ انتخاب‌شده هنوز ذخیره نشده است.');
      return;
    }

    const sourceKey = `${this.voiceId}:${chapterId}`;
    const isSameSource = this.activeSourceKey === sourceKey && Boolean(this.audio.src);

    if (src.offline) {
      // Offline audio starts directly from local disk/APK assets.
      // Only show a loading indicator if playback somehow takes > 600ms.
      this.loadingTimer = window.setTimeout(() => {
        if (!this.disposed && this.activeChapterId === chapterId && this.status !== 'playing' && this.status !== 'error') {
          this.setStatus('loading');
        }
      }, 600);
    } else {
      // Unbundled network TTS fallback: show loading immediately
      this.setStatus('loading');
    }

    try {
      if (!isSameSource) {
        this.activeSourceKey = sourceKey;
        this.audio.src = src.url;
        this.audio.load();
      }
      this.audio.muted = this.muted;
      const safeStart = Math.max(0, startAtSec);
      if (safeStart > 0) {
        if (this.audio.readyState >= 1) {
          this.audio.currentTime = safeStart;
        } else {
          const onMeta = () => {
            if (!this.disposed && this.activeChapterId === chapterId) {
              this.audio.currentTime = safeStart;
            }
          };
          this.audio.addEventListener('loadedmetadata', onMeta, { once: true });
        }
      } else if (isSameSource) {
        this.audio.currentTime = 0;
      }

      await this.audio.play();
    } catch (err) {
      if (this.disposed || this.activeChapterId !== chapterId) return;
      this.clearLoadingTimer();
      // AbortError happens naturally if user rapidly switches chapters
      if (err instanceof DOMException && err.name === 'AbortError') return;
      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        this.setStatus('paused');
        return;
      }
      const message = src.offline
        ? 'خطا در پخش فایل صوتی آفلاین'
        : 'این فصل هنوز آفلاین نشده و اتصال به سرور صدا برقرار نشد.';
      this.setStatus('error', message);
    }
  }

  pause(): void {
    if (this.disposed) return;
    this.clearLoadingTimer();
    this.audio.pause();
    if (this.status === 'loading') {
      this.setStatus('paused');
    }
  }

  resume(): void {
    if (this.disposed) return;
    if (!this.activeSourceKey && this.activeChapterId) {
      void this.playChapter(this.activeChapterId, 0);
      return;
    }
    this.audio.muted = this.muted;
    void this.audio.play().catch((err) => {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      this.setStatus('paused');
    });
  }

  stop(): void {
    if (this.disposed) return;
    this.clearLoadingTimer();
    this.activeChapterId = null;
    this.activeSourceKey = null;
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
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
    this.clearLoadingTimer();
    this.activeChapterId = null;
    this.activeSourceKey = null;
    this.audio.pause();
    this.audio.removeAttribute('src');
    this.audio.load();
  }
}
