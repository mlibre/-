/**
 * Client-side narrator audio manager with offline-first playback:
 * 1. First loads the bundled offline MP3 inside `./audio/<storyId>/<chapterId>.mp3`
 *    (so the Android APK and web app work completely offline after install).
 * 2. Falls back to server-side Gemini TTS (`/api/narrate/:chapterId`) only when
 *    a chapter's offline MP3 is not yet bundled in the app.
 *
 * Also keeps a silent next-chapter preload for seamless transitions.
 */

export type NarratorStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface NarratorCallbacks {
  onStatusChange?: (status: NarratorStatus, error?: string) => void;
  onProgress?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}

export const BUNDLED_OFFLINE_CHAPTERS = new Set([
  's1',
  's2',
  's3',
  's4',
  's5',
  's6',
  's7',
  's8',
  's9',
]);

export class StorybookNarrator {
  private audio: HTMLAudioElement;
  private storyId: string;
  private urlCache = new Map<string, string>();
  private blobUrls = new Set<string>();
  private fetchInFlight = new Map<string, Promise<string>>();
  private activeChapterId: string | null = null;
  private muted = false;
  private status: NarratorStatus = 'idle';
  private callbacks: NarratorCallbacks;
  private disposed = false;

  constructor(callbacks: NarratorCallbacks = {}, storyId = 'isa') {
    this.callbacks = callbacks;
    this.storyId = storyId;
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

  private async tryLoadOffline(chapterId: string): Promise<string | null> {
    if (!BUNDLED_OFFLINE_CHAPTERS.has(chapterId)) {
      return null;
    }
    const localUrl = `./audio/${encodeURIComponent(this.storyId)}/${encodeURIComponent(chapterId)}.mp3`;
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
    const cached = this.urlCache.get(chapterId);
    if (cached) return cached;

    const pending = this.fetchInFlight.get(chapterId);
    if (pending) return pending;

    const promise = (async () => {
      // 1. Offline bundled MP3 (instant, works with zero internet inside Android APK)
      const offlineUrl = await this.tryLoadOffline(chapterId);
      if (offlineUrl) {
        this.urlCache.set(chapterId, offlineUrl);
        return offlineUrl;
      }

      // 2. Fallback to dev/server TTS route only when file isn't bundled yet
      const res = await fetch(`/api/narrate/${encodeURIComponent(chapterId)}?v=5`);
      if (!res.ok) {
        let msg = 'فایل صوتی این فصل هنوز آفلاین نشده و اتصال به سرور صدا در دسترس نیست.';
        try {
          const data = await res.json();
          if (data?.error) msg = String(data.error);
        } catch {
          // Keep friendly Persian offline message
        }
        throw new Error(msg);
      }
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      this.blobUrls.add(objUrl);
      this.urlCache.set(chapterId, objUrl);
      return objUrl;
    })();

    this.fetchInFlight.set(chapterId, promise);
    try {
      return await promise;
    } finally {
      this.fetchInFlight.delete(chapterId);
    }
  }

  preload(chapterId: string): void {
    if (this.urlCache.has(chapterId) || this.fetchInFlight.has(chapterId)) return;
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
