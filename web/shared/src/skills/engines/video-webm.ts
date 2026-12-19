/**
 * Client-side video renderer (ADR-1023). tc-20 turns a narration script into a
 * simple teaching video entirely in the browser: frames are drawn on a canvas,
 * captured with MediaRecorder and uploaded as WebM, with a matching SRT track.
 * No ffmpeg, no server-side encoding, no cloud media provider.
 */

export type VideoFrame = { title: string; text: string; seconds: number };

export type VideoSpec = { title: string; width: number; height: number; frames: VideoFrame[] };

const FONTS = '"Microsoft YaHei", "Noto Sans SC", sans-serif';

export function buildVideoSpec(input: { title?: string; script?: string; resolution?: string }): VideoSpec {
  const [width, height] = (input.resolution ?? '1280x720')
    .split('x')
    .map((part) => Number(part.trim()))
    .filter((value) => Number.isFinite(value) && value > 0);
  const title = (input.title ?? '').trim() || '教学微课';
  const lines = (input.script ?? '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const paragraphs = lines.length ? lines : ['（未提供旁白，已生成占位画面）'];
  // A frame per narration paragraph, capped so a long script cannot produce an
  // unbounded recording; long paragraphs are split into readable chunks.
  const chunks: string[] = [];
  for (const paragraph of paragraphs) {
    const runes = [...paragraph];
    for (let start = 0; start < runes.length; start += 60) {
      chunks.push(runes.slice(start, start + 60).join(''));
    }
  }
  const frames: VideoFrame[] = [
    { title, text: '多态教学辅助工作站 · 本机渲染', seconds: 3 },
    ...chunks.slice(0, 12).map((text, index) => ({
      title: `第 ${index + 1} 段`,
      text,
      seconds: Math.min(10, Math.max(3, Math.ceil([...text].length / 12))),
    })),
    { title: '小结', text: '回顾要点 · 完成练习', seconds: 3 },
  ];
  return { title, width: width || 1280, height: height || 720, frames };
}

export function buildSrt(frames: VideoFrame[]): string {
  const timestamp = (totalSeconds: number): string => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const millis = Math.round((totalSeconds - Math.floor(totalSeconds)) * 1000);
    const pad = (value: number, size = 2) => String(value).padStart(size, '0');
    return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(millis, 3)}`;
  };
  let cursor = 0;
  const blocks = frames.map((frame, index) => {
    const start = cursor;
    const end = start + frame.seconds;
    cursor = end;
    return `${index + 1}\n${timestamp(start)} --> ${timestamp(end)}\n${frame.text}\n`;
  });
  return blocks.join('\n');
}

export function videoFilename(title: string, extension = 'webm'): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '').trim() || '教学微课';
  return `${clean.slice(0, 80)}.${extension}`;
}

function drawFrame(ctx: CanvasRenderingContext2D, spec: VideoSpec, frame: VideoFrame, index: number, total: number) {
  const { width, height } = spec;
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#0f172a');
  gradient.addColorStop(1, '#1e3a8a');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(width * 0.08, height * 0.18, width * 0.04, height * 0.5);
  ctx.fillStyle = '#f8fafc';
  ctx.font = `bold ${Math.round(height * 0.075)}px ${FONTS}`;
  ctx.fillText(frame.title, width * 0.16, height * 0.3);
  ctx.fillStyle = '#cbd5e1';
  ctx.font = `${Math.round(height * 0.05)}px ${FONTS}`;
  const runes = [...frame.text];
  const perLine = Math.floor(width / (height * 0.05)) - 2;
  for (let line = 0; line * perLine < runes.length && line < 5; line += 1) {
    ctx.fillText(runes.slice(line * perLine, (line + 1) * perLine).join(''), width * 0.16, height * 0.45 + line * height * 0.075);
  }
  ctx.fillStyle = '#94a3b8';
  ctx.font = `${Math.round(height * 0.032)}px ${FONTS}`;
  ctx.fillText(`${index + 1} / ${total}`, width * 0.08, height * 0.9);
}

function supportedMime(): string {
  const candidates = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) return mime;
  }
  throw new Error('当前浏览器不支持 MediaRecorder WebM 录制');
}

const MP4_FPS = 30;

function avcCodec(width: number, height: number): string {
  // Baseline level 3.1 covers 720p30; 1080p30 and 1080x1920 need level 4.0.
  const pixels = width * height;
  return pixels <= 1280 * 720 ? 'avc1.42001f' : 'avc1.420028';
}

/**
 * Offline WebCodecs MP4 render (ADR-1023): frames are drawn at a fixed 30 fps
 * cadence and encoded with VideoEncoder, then muxed by mp4-muxer. A 60–120s
 * lesson encodes faster than real time because no MediaRecorder clock is
 * involved. The caller falls back to WebM when WebCodecs is unavailable.
 */
export async function renderVideoMp4(
  spec: VideoSpec,
  onProgress?: (ratio: number) => void,
): Promise<Blob> {
  if (typeof document === 'undefined' || typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') {
    throw new Error('当前浏览器不支持 WebCodecs MP4 编码');
  }
  const totalSeconds = spec.frames.reduce((sum, frame) => sum + frame.seconds, 0);
  if (totalSeconds <= 0) throw new Error('视频没有可渲染的画面');
  const totalFrames = Math.round(totalSeconds * MP4_FPS);
  if (totalFrames > MP4_FPS * 180) throw new Error('视频时长超过 180 秒上限');

  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 不可用');

  const { Muxer, ArrayBufferTarget } = await import('mp4-muxer');
  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: { codec: 'avc', width: spec.width, height: spec.height, frameRate: MP4_FPS },
    fastStart: 'in-memory',
  });

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
    error: (error) => {
      encoderError = error instanceof Error ? error : new Error(String(error));
    },
  });
  const config: VideoEncoderConfig = {
    codec: avcCodec(spec.width, spec.height),
    width: spec.width,
    height: spec.height,
    bitrate: Math.min(8_000_000, Math.max(2_000_000, spec.width * spec.height * 3)),
    framerate: MP4_FPS,
    avc: { format: 'avc' },
  };
  const support = await VideoEncoder.isConfigSupported(config);
  if (!support.supported) throw new Error(`浏览器不支持 ${config.codec} 编码`);
  encoder.configure(config);

  const frameEnds: number[] = [];
  let cursor = 0;
  for (const frame of spec.frames) {
    cursor += frame.seconds;
    frameEnds.push(cursor);
  }
  const stepMicros = Math.round(1_000_000 / MP4_FPS);
  let frameIndex = 0;
  for (let i = 0; i < totalFrames; i += 1) {
    const seconds = i / MP4_FPS;
    while (frameIndex < frameEnds.length - 1 && seconds >= frameEnds[frameIndex]) frameIndex += 1;
    drawFrame(ctx, spec, spec.frames[frameIndex], frameIndex, spec.frames.length);
    const videoFrame = new VideoFrame(canvas, { timestamp: i * stepMicros, duration: stepMicros });
    encoder.encode(videoFrame, { keyFrame: i % (MP4_FPS * 2) === 0 });
    videoFrame.close();
    if (i % 30 === 0) {
      onProgress?.(i / totalFrames);
      // Bound the encoder queue so a long lesson does not hold every frame.
      if (encoder.encodeQueueSize > 20) await new Promise((resolve) => window.setTimeout(resolve, 0));
      if (encoderError) throw encoderError;
    }
  }
  await encoder.flush();
  if (encoderError) throw encoderError;
  muxer.finalize();
  encoder.close();
  onProgress?.(1);
  return new Blob([target.buffer], { type: 'video/mp4' });
}

export interface RenderedVideo {
  blob: Blob;
  extension: 'mp4' | 'webm';
}

export async function renderVideo(
  spec: VideoSpec,
  onProgress?: (ratio: number) => void,
): Promise<RenderedVideo> {
  if (typeof VideoEncoder !== 'undefined') {
    try {
      return { blob: await renderVideoMp4(spec, onProgress), extension: 'mp4' };
    } catch {
      // Older browsers/GPU policies can expose VideoEncoder yet reject AVC.
      // Falling back to the local WebM recorder is visible in the UI message.
    }
  }
  return { blob: await renderVideoWebm(spec, onProgress), extension: 'webm' };
}

export async function renderVideoWebm(
  spec: VideoSpec,
  onProgress?: (ratio: number) => void,
): Promise<Blob> {
  if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
    throw new Error('视频渲染需要浏览器环境');
  }
  const canvas = document.createElement('canvas');
  canvas.width = spec.width;
  canvas.height = spec.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D 不可用');
  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, { mimeType: supportedMime(), videoBitsPerSecond: 4_000_000 });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };
  const finished = new Promise<void>((resolve, reject) => {
    recorder.onstop = () => resolve();
    recorder.onerror = () => reject(new Error('录制失败'));
  });
  recorder.start(250);
  const totalSeconds = spec.frames.reduce((sum, frame) => sum + frame.seconds, 0);
  let elapsed = 0;
  for (let index = 0; index < spec.frames.length; index += 1) {
    const frame = spec.frames[index];
    const until = elapsed + frame.seconds;
    while (elapsed < until) {
      drawFrame(ctx, spec, frame, index, spec.frames.length);
      onProgress?.(Math.min(1, elapsed / totalSeconds));
      await new Promise((resolve) => window.setTimeout(resolve, 200));
      elapsed += 0.2;
    }
  }
  recorder.stop();
  stream.getTracks().forEach((track) => track.stop());
  await finished;
  onProgress?.(1);
  return new Blob(chunks, { type: 'video/webm' });
}
