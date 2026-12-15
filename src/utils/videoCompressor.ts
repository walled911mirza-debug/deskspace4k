import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export const VIDEO_COMPRESSION_THRESHOLD_BYTES = 50 * 1024 * 1024; // 50 MB Supabase bucket object limit

const FFMPEG_CORE_VERSION = '0.12.9';
const CORE_CDN_BASES = [
  `https://cdn.jsdelivr.net/npm/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/esm`,
  `https://unpkg.com/@ffmpeg/core@${FFMPEG_CORE_VERSION}/dist/esm`,
];

export interface VideoCompressionProgress {
  percent: number;
  elapsedSec: number;
  estimatedTotalSec: number;
  stage?: 'loading_ffmpeg' | 'compressing' | 'finalizing';
}

export type VideoAudioMode = 'strip' | 'aac';

export interface VideoCompressionOptions {
  /**
   * Maximum target file size in bytes (defaults to 50 MB).
   * Videos are always processed through FFmpeg (H.264 +faststart) unless `skipIfUnderThreshold` is explicitly true.
   */
  maxSizeBytes?: number;
  skipIfUnderThreshold?: boolean;
  maxDimension?: number;
  crf?: number;
  maxBitrateKbps?: number;
  audioMode?: VideoAudioMode;
  onProgress?: (progress: VideoCompressionProgress) => void;
  signal?: AbortSignal;
}

export interface VideoCompressionResult {
  blob: Blob;
  file: File;
  wasCompressed: boolean;
  wasTranscoded: boolean;
  originalSizeBytes: number;
  compressedSizeBytes: number;
  width: number;
  height: number;
  durationSeconds: number;
  compressionRatioPercent: number;
}

const processedVideoBlobs = new WeakSet<Blob>();

export function markVideoAsFFmpegProcessed(fileOrBlob: Blob | null | undefined): void {
  if (fileOrBlob) {
    processedVideoBlobs.add(fileOrBlob);
  }
}

export function isVideoFFmpegProcessed(fileOrBlob: Blob | null | undefined): boolean {
  return Boolean(fileOrBlob && processedVideoBlobs.has(fileOrBlob));
}

export function formatBytesMB(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function toEvenDimension(value: number): number {
  const rounded = Math.max(2, Math.round(value));
  return rounded % 2 === 0 ? rounded : rounded - 1;
}

function getFileExtension(fileName: string): string {
  const match = (fileName || '').match(/\.([a-zA-Z0-9]+)$/);
  return match?.[1]?.toLowerCase() || 'mp4';
}

function replaceFileExtension(fileName: string, ext: 'mp4' | 'webm' = 'mp4'): string {
  const stripped = (fileName || 'animated_wallpaper').replace(/\.[^/.]+$/, '');
  return `${stripped}_h264_faststart.${ext}`;
}

let cachedCoreBlobUrls: { coreURL: string; wasmURL: string } | null = null;
let ffmpegInstance: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;
let compressionMutex: Promise<void> = Promise.resolve();

function resetFFmpegInstance(): void {
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {
      // ignore termination error
    }
    ffmpegInstance = null;
  }
  ffmpegLoadPromise = null;
}

async function resolveFFmpegCoreUrls(): Promise<{ coreURL: string; wasmURL: string }> {
  if (cachedCoreBlobUrls) {
    return cachedCoreBlobUrls;
  }

  let lastError: Error | null = null;
  for (const base of CORE_CDN_BASES) {
    try {
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${base}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${base}/ffmpeg-core.wasm`, 'application/wasm'),
      ]);
      cachedCoreBlobUrls = { coreURL, wasmURL };
      return cachedCoreBlobUrls;
    } catch (err: any) {
      lastError = err instanceof Error ? err : new Error(String(err || 'Failed to download ffmpeg-core'));
    }
  }

  throw lastError || new Error('Failed to load ffmpeg.wasm core assets.');
}

async function getLoadedFFmpeg(signal?: AbortSignal): Promise<FFmpeg> {
  if (signal?.aborted) {
    throw new DOMException('Compression aborted', 'AbortError');
  }

  if (ffmpegInstance && ffmpegInstance.loaded) {
    return ffmpegInstance;
  }

  if (!ffmpegLoadPromise) {
    ffmpegLoadPromise = (async () => {
      const instance = new FFmpeg();
      const { coreURL, wasmURL } = await resolveFFmpegCoreUrls();
      await instance.load({ coreURL, wasmURL });
      ffmpegInstance = instance;
      return instance;
    })().catch((err) => {
      resetFFmpegInstance();
      throw err;
    });
  }

  return ffmpegLoadPromise;
}

async function probeVideoMetadata(
  file: File
): Promise<{ width: number; height: number; durationSeconds: number }> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      resolve({ width: 0, height: 0, durationSeconds: 0 });
      return;
    }

    let objectUrl: string | null = null;
    let video: HTMLVideoElement | null = null;
    let settled = false;

    const finish = (dims: { width: number; height: number; durationSeconds: number }) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (video) {
        try {
          video.onloadedmetadata = null;
          video.onerror = null;
          video.removeAttribute('src');
          video.load();
        } catch {
          // ignore
        }
        video = null;
      }
      if (objectUrl) {
        try {
          URL.revokeObjectURL(objectUrl);
        } catch {
          // ignore
        }
        objectUrl = null;
      }
      resolve(dims);
    };

    const timer = setTimeout(() => {
      finish({ width: 0, height: 0, durationSeconds: 0 });
    }, 4500);

    try {
      objectUrl = URL.createObjectURL(file);
      video = document.createElement('video');
      video.muted = true;
      video.playsInline = true;
      video.preload = 'metadata';

      video.onloadedmetadata = () => {
        finish({
          width: video?.videoWidth || 0,
          height: video?.videoHeight || 0,
          durationSeconds:
            video && Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0,
        });
      };

      video.onerror = () => {
        finish({ width: 0, height: 0, durationSeconds: 0 });
      };

      video.src = objectUrl;
    } catch {
      finish({ width: 0, height: 0, durationSeconds: 0 });
    }
  });
}

async function runFFmpegTranscode(
  ffmpeg: FFmpeg,
  inputName: string,
  outputName: string,
  maxDimension: number,
  crf: number,
  maxBitrateKbps: number,
  audioMode: VideoAudioMode,
  signal?: AbortSignal
): Promise<Uint8Array<ArrayBuffer>> {
  const scaleFilter = `scale='trunc(iw*min(1,${maxDimension}/max(iw,ih))/2)*2':'trunc(ih*min(1,${maxDimension}/max(iw,ih))/2)*2'`;
  const bufSizeKbps = maxBitrateKbps * 2;

  const audioArgs =
    audioMode === 'aac'
      ? ['-map', '0:v:0', '-map', '0:a?', '-c:a', 'aac', '-b:a', '128k', '-ac', '2']
      : ['-an'];

  const exitCode = await ffmpeg.exec(
    [
      '-i',
      inputName,
      '-vf',
      scaleFilter,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-profile:v',
      'main',
      '-level',
      '4.1',
      '-g',
      '48',
      '-keyint_min',
      '24',
      '-sc_threshold',
      '0',
      '-crf',
      String(crf),
      '-maxrate',
      `${maxBitrateKbps}k`,
      '-bufsize',
      `${bufSizeKbps}k`,
      '-pix_fmt',
      'yuv420p',
      ...audioArgs,
      '-movflags',
      '+faststart',
      outputName,
    ],
    undefined,
    signal ? { signal } : undefined
  );

  if (signal?.aborted) {
    throw new DOMException('Compression aborted', 'AbortError');
  }

  if (exitCode !== 0) {
    throw new Error(`FFmpeg encoding exited with code ${exitCode}.`);
  }

  const rawData = await ffmpeg.readFile(outputName, undefined, signal ? { signal } : undefined);
  if (typeof rawData === 'string') {
    throw new Error('Unexpected string output from FFmpeg binary read.');
  }

  // Copy into a dedicated ArrayBuffer-backed Uint8Array so Blob construction is strictly valid
  const buffer = new ArrayBuffer(rawData.byteLength);
  const copy = new Uint8Array(buffer);
  copy.set(rawData);
  return copy;
}

/**
 * Automatically processes uploaded video files in the browser via FFmpeg (H.264 + AAC/-an + -movflags +faststart),
 * optimizes streaming VBV parameters to prevent buffering, and returns a standard Blob + File.
 */
export async function compressVideoForWallpaper(
  file: File,
  options: VideoCompressionOptions = {}
): Promise<VideoCompressionResult> {
  const maxSizeBytes = options.maxSizeBytes ?? VIDEO_COMPRESSION_THRESHOLD_BYTES;
  const skipIfUnderThreshold = options.skipIfUnderThreshold ?? false;
  const maxDimension = options.maxDimension ?? 1920;
  const crf = options.crf ?? 25;
  const maxBitrateKbps = options.maxBitrateKbps ?? 4500;
  const audioMode: VideoAudioMode = options.audioMode ?? 'strip';
  const { onProgress, signal } = options;

  if (signal?.aborted) {
    throw new DOMException('Compression aborted', 'AbortError');
  }

  if (skipIfUnderThreshold && file.size <= maxSizeBytes) {
    onProgress?.({ percent: 100, elapsedSec: 0, estimatedTotalSec: 0, stage: 'finalizing' });
    return {
      blob: file,
      file,
      wasCompressed: false,
      wasTranscoded: false,
      originalSizeBytes: file.size,
      compressedSizeBytes: file.size,
      width: 0,
      height: 0,
      durationSeconds: 0,
      compressionRatioPercent: 0,
    };
  }

  // Acquire sequential mutex so concurrent selections/queues share the WASM worker cleanly
  const previousLock = compressionMutex;
  let releaseLock!: () => void;
  compressionMutex = new Promise<void>((resolve) => {
    releaseLock = resolve;
  });

  await previousLock;

  try {
    if (signal?.aborted) {
      throw new DOMException('Compression aborted', 'AbortError');
    }

    const startedAtMs = performance.now();
    const metaPromise = probeVideoMetadata(file);

    onProgress?.({
      percent: 2,
      elapsedSec: 0,
      estimatedTotalSec: 12,
      stage: 'loading_ffmpeg',
    });

    const handleAbort = () => {
      resetFFmpegInstance();
    };
    signal?.addEventListener('abort', handleAbort, { once: true });

    let ffmpeg: FFmpeg;
    let progressHandler: (({ progress }: { progress: number; time: number }) => void) | null = null;
    const jobId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const inputName = `input_${jobId}.${getFileExtension(file.name)}`;
    const outputName = `output_${jobId}.mp4`;
    let currentPassBase = 10;
    let currentPassSpan = 86;

    try {
      ffmpeg = await getLoadedFFmpeg(signal);
      const meta = await metaPromise;

      if (signal?.aborted) {
        throw new DOMException('Compression aborted', 'AbortError');
      }

      onProgress?.({
        percent: 10,
        elapsedSec: Math.round((performance.now() - startedAtMs) / 1000),
        estimatedTotalSec: Math.max(4, Math.round(meta.durationSeconds || 12)),
        stage: 'compressing',
      });

      progressHandler = ({ progress }) => {
        if (signal?.aborted) return;
        const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
        const pct = Math.min(98, Math.max(currentPassBase, Math.round(currentPassBase + clamped * currentPassSpan)));
        const elapsedSec = Math.round((performance.now() - startedAtMs) / 1000);
        const estimatedTotalSec =
          clamped > 0.08
            ? Math.max(elapsedSec + 1, Math.round(elapsedSec / clamped))
            : Math.max(5, Math.round(meta.durationSeconds || 12));

        onProgress?.({
          percent: pct,
          elapsedSec,
          estimatedTotalSec,
          stage: 'compressing',
        });
      };

      ffmpeg.on('progress', progressHandler);

      const inputBytes = await fetchFile(file);
      if (signal?.aborted) {
        throw new DOMException('Compression aborted', 'AbortError');
      }

      await ffmpeg.writeFile(inputName, inputBytes, signal ? { signal } : undefined);

      let outputBytes = await runFFmpegTranscode(
        ffmpeg,
        inputName,
        outputName,
        maxDimension,
        crf,
        maxBitrateKbps,
        audioMode,
        signal
      );

      let compressedBlob = new Blob([outputBytes], { type: 'video/mp4' });

      // If still larger than maxSizeBytes (e.g. 50 MB Supabase Storage limit), run a tighter 720p CRF-30 pass
      if (compressedBlob.size > maxSizeBytes) {
        try {
          await ffmpeg.deleteFile(outputName);
        } catch {
          // ignore
        }
        currentPassBase = 55;
        currentPassSpan = 43;
        outputBytes = await runFFmpegTranscode(
          ffmpeg,
          inputName,
          outputName,
          Math.min(maxDimension, 1280),
          Math.max(crf, 30),
          Math.min(maxBitrateKbps, 2800),
          audioMode,
          signal
        );
        compressedBlob = new Blob([outputBytes], { type: 'video/mp4' });
      }

      if (!compressedBlob || compressedBlob.size === 0) {
        throw new Error('FFmpeg encoding produced an empty output Blob.');
      }

      const targetWidth =
        meta.width > 0
          ? toEvenDimension(
              meta.width * (Math.max(meta.width, meta.height) > maxDimension ? maxDimension / Math.max(meta.width, meta.height) : 1)
            )
          : 0;
      const targetHeight =
        meta.height > 0
          ? toEvenDimension(
              meta.height * (Math.max(meta.width, meta.height) > maxDimension ? maxDimension / Math.max(meta.width, meta.height) : 1)
            )
          : 0;

      // Always prefer the H.264 +faststart MP4 output whenever it fits within maxSizeBytes
      // so every uploaded video guarantees instant byte-range streaming without buffering.
      const keepOriginalFallback = compressedBlob.size > maxSizeBytes && file.size <= maxSizeBytes;
      const finalBlob: Blob = keepOriginalFallback ? file : compressedBlob;
      const finalFile = keepOriginalFallback
        ? file
        : new File([compressedBlob], replaceFileExtension(file.name, 'mp4'), {
            type: 'video/mp4',
            lastModified: Date.now(),
          });

      markVideoAsFFmpegProcessed(finalBlob);
      markVideoAsFFmpegProcessed(finalFile);

      const savedPercent =
        file.size > 0 && finalBlob.size < file.size
          ? Math.max(0, Math.round(((file.size - finalBlob.size) / file.size) * 100))
          : 0;

      onProgress?.({
        percent: 100,
        elapsedSec: Math.round((performance.now() - startedAtMs) / 1000),
        estimatedTotalSec: Math.round((performance.now() - startedAtMs) / 1000),
        stage: 'finalizing',
      });

      return {
        blob: finalBlob,
        file: finalFile,
        wasCompressed: finalBlob.size < file.size,
        wasTranscoded: !keepOriginalFallback,
        originalSizeBytes: file.size,
        compressedSizeBytes: finalBlob.size,
        width: targetWidth,
        height: targetHeight,
        durationSeconds: meta.durationSeconds,
        compressionRatioPercent: savedPercent,
      };
    } catch (err: any) {
      if (signal?.aborted || err?.name === 'AbortError') {
        resetFFmpegInstance();
        throw new DOMException('Compression aborted', 'AbortError');
      }
      throw err instanceof Error ? err : new Error(String(err || 'FFmpeg compression failed.'));
    } finally {
      signal?.removeEventListener('abort', handleAbort);
      if (ffmpegInstance) {
        if (progressHandler) {
          try {
            ffmpegInstance.off('progress', progressHandler);
          } catch {
            // ignore
          }
        }
        try {
          await ffmpegInstance.deleteFile(inputName);
        } catch {
          // ignore
        }
        try {
          await ffmpegInstance.deleteFile(outputName);
        } catch {
          // ignore
        }
      }
    }
  } finally {
    releaseLock();
  }
}
