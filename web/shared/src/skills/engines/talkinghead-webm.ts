import { buildVideoSpec, renderVideoWebm, type VideoFrame, type VideoSpec } from './video-webm';

/**
 * Client-side digital presenter (ADR-1023). tc-23 returns a spoken script with
 * a mouth-shape timeline; the browser reads the script lines, draws a simple
 * presenter frame sequence and records WebM locally. This is the "local
 * equivalent" the plan requires — not a lip-sync algorithm.
 */

export function parseNarrationLines(markdown: string): string[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  for (const raw of lines) {
    let line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    if (/^[|>]/.test(line)) continue; // tables and quoted timelines stay out
    line = line.replace(/^(?:-|\*|•)\s*/, '');
    const numbered = line.match(/^[（(]?\d+[）).、:：]\s*(.*)$/);
    if (numbered) line = numbered[1];
    line = line.replace(/\*\*|`/g, '').trim();
    if (line.length < 4) continue;
    out.push(line);
  }
  return out;
}

export function buildTalkingSpec(markdown: string, title: string): VideoSpec {
  const narration = parseNarrationLines(markdown);
  const script = narration.length ? narration.join('\n') : markdown.slice(0, 2000);
  return buildVideoSpec({ title, script, resolution: '1280x720' });
}

export function talkingFrames(markdown: string, title: string): VideoFrame[] {
  return buildTalkingSpec(markdown, title).frames;
}

export async function renderTalkingHead(markdown: string, title: string): Promise<{ blob: Blob; spec: VideoSpec }> {
  const spec = buildTalkingSpec(markdown, title);
  if (spec.frames.length < 2) throw new Error('讲稿内容不足以生成数字人视频');
  const blob = await renderVideoWebm(spec);
  return { blob, spec };
}

export function talkingFilename(title: string): string {
  const clean = title.replace(/[\\/:*?"<>|]/g, '').trim() || '数字人讲师';
  return `${clean.slice(0, 80)}.webm`;
}
