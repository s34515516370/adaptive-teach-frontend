import { z } from 'zod';

/**
 * Client-first skill contracts (ADR-1023). The model may only return these
 * JSON shapes; browser engines render them deterministically, so an invalid
 * payload is rejected before anything reaches a canvas or a .pptx writer.
 */

export const ModelPolicySchema = z.object({
  tier: z.enum(['fast', 'standard', 'deep', 'vision']).default('standard'),
  context_tokens: z.number().int().positive().max(131072).default(4096),
  max_output_tokens: z.number().int().positive().max(32768).default(2048),
  thinking: z.enum(['off', 'auto', 'on']).default('off'),
  level: z.enum(['low', 'medium', 'high', 'max']).optional(),
  temperature: z.number().min(0).max(2).optional(),
  json: z.boolean().default(true),
});
export type ModelPolicy = z.infer<typeof ModelPolicySchema>;

export const ArtifactContractSchema = z.object({
  run_id: z.string().min(1),
  formats: z.array(z.string()).min(1),
  max_bytes: z.number().int().positive().default(10 * 1024 * 1024),
  upload_path: z.string().min(1),
  complete_path: z.string().min(1),
  sha256_required: z.boolean().default(true),
  role: z.enum(['primary', 'preview', 'zip', 'poster']).default('primary'),
});
export type ArtifactContract = z.infer<typeof ArtifactContractSchema>;

const SlideSchema = z.object({
  title: z.string().min(1).max(120),
  bullets: z.array(z.string().max(400)).max(12).default([]),
  notes: z.string().max(2000).optional(),
  layout: z.enum(['title', 'content', 'two-column', 'table', 'chart', 'section']).default('content'),
  table: z
    .object({ headers: z.array(z.string()).max(10), rows: z.array(z.array(z.string())).max(40) })
    .optional(),
  chart: z
    .object({
      type: z.enum(['bar', 'line', 'pie']),
      labels: z.array(z.string()).max(30),
      values: z.array(z.number()).max(30),
    })
    .optional(),
});
export type DeckSlide = z.infer<typeof SlideSchema>;

export const DeckSpecSchema = z.object({
  version: z.literal('1.0').default('1.0'),
  title: z.string().min(1).max(200),
  subtitle: z.string().max(200).optional(),
  theme: z.enum(['default', 'academic', 'warm', 'contrast']).default('default'),
  slides: z.array(SlideSchema).min(1).max(60),
});
export type DeckSpec = z.infer<typeof DeckSpecSchema>;

const Vec3Schema = z.tuple([z.number(), z.number(), z.number()]);
const GeometrySchema = z.enum(['box', 'sphere', 'cylinder', 'cone', 'torus', 'lathe', 'extrude', 'glb']);
const InteractionSchema = z.enum(['click', 'drag', 'slider', 'toggle', 'none']);

const SceneNodeSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(120).optional(),
  geometry: GeometrySchema,
  position: Vec3Schema,
  rotation: Vec3Schema.optional(),
  scale: Vec3Schema.optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  asset: z
    .string()
    .max(512)
    .refine((value) => value === '' || (/^\/(assets|models)\//.test(value) && !value.includes('..')), {
      message: 'asset 只允许 /assets 或 /models 下的相对路径',
    })
    .optional(),
});

const SceneStepSchema = z.object({
  title: z.string().min(1).max(120),
  instruction: z.string().min(1).max(600),
  focus: z.array(z.string()).max(8).default([]),
  interaction: InteractionSchema.default('none'),
});

export const SceneSpecSchema = z
  .object({
    version: z.literal('1.0').default('1.0'),
    title: z.string().min(1).max(200),
    subject: z.string().max(80).optional(),
    grade: z.string().max(80).optional(),
    camera: z
      .object({
        position: Vec3Schema.default([0, 1.6, 4]),
        target: Vec3Schema.default([0, 0, 0]),
        fov: z.number().min(20).max(100).default(50),
      })
      .default({}),
    background: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#0f1115'),
    nodes: z.array(SceneNodeSchema).min(1).max(80),
    steps: z.array(SceneStepSchema).min(1).max(12),
    physics: z
      .object({ enabled: z.boolean().default(false), gravity: z.number().min(-20).max(0).default(-9.8) })
      .optional(),
    runtime: z.literal('three').default('three'),
  })
  .strict();
export type SceneSpec = z.infer<typeof SceneSpecSchema>;

/** Parse helpers used by engines and tests; throws ZodError on invalid data. */
export const parseDeckSpec = (value: unknown): DeckSpec => DeckSpecSchema.parse(value);
export const parseSceneSpec = (value: unknown): SceneSpec => SceneSpecSchema.parse(value);

export function safeParseJson<T>(schema: z.ZodType<T>, text: string): { ok: true; value: T } | { ok: false; error: string } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch (error) {
    return { ok: false, error: `JSON 解析失败：${(error as Error).message}` };
  }
  const result = schema.safeParse(json);
  return result.success ? { ok: true, value: result.data } : { ok: false, error: result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('；') };
}
