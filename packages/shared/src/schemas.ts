import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

export const adminUserCreateSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  name: z.string().trim().max(80).default(''),
  isSuperAdmin: z.boolean().default(false),
});

export const projectCreateSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().default(''),
});
export const projectUpdateSchema = projectCreateSchema.partial();

export const folderCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  parentId: z.string().nullable().optional(),
});
export const folderUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  parentId: z.string().nullable().optional(),
  position: z.number().int().optional(),
});

export const documentTypeSchema = z.enum(['TEXT', 'DRAWING']);
export const documentKindSchema = z.enum(['CHAPTER', 'NOTE']);

export const documentCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: documentTypeSchema.default('TEXT'),
  folderId: z.string().nullable().optional(),
});
export const documentUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  folderId: z.string().nullable().optional(),
  position: z.number().int().optional(),
});

export const textOpSchema = z.object({
  t: z.number().int().nonnegative(),
  at: z.number().int().nonnegative(),
  del: z.number().int().nonnegative(),
  ins: z.string().max(20_000),
});

export const contentSaveSchema = z.object({
  content: z.unknown(),
  /** Version de contenu attendue (anti-écrasement entre deux onglets). */
  rev: z.number().int().nonnegative(),
  /** Chapitres uniquement : journal de frappe depuis la dernière sauvegarde. */
  ops: z.array(textOpSchema).max(5000).optional(),
  /** Chapitres uniquement : tentatives bloquées côté éditeur depuis la dernière sauvegarde. */
  blocked: z
    .array(
      z.object({
        t: z.number().int(),
        kind: z.enum(['PASTE_BLOCKED', 'INJECTION_BLOCKED']),
        size: z.number().int(),
      }),
    )
    .max(100)
    .optional(),
});

export const versionCreateSchema = z.object({ label: z.string().trim().max(120).optional() });

export const storylineCreateSchema = z.object({
  name: z.string().trim().min(1).max(60),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  characterDocId: z.string().nullable().optional(),
});
export const storylineUpdateSchema = storylineCreateSchema
  .partial()
  .extend({ position: z.number().int().optional() });

export const nodeLaneSchema = z.object({ storylineId: z.string(), action: z.string().max(300).default('') });
export const nodeCreateSchema = z.object({
  title: z.string().trim().min(1).max(160),
  summary: z.string().max(2000).optional().default(''),
  time: z.number().finite(),
  timeLabel: z.string().max(40).optional().default(''),
  lanes: z.array(nodeLaneSchema).min(1),
});
export const nodeUpdateSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  summary: z.string().max(2000).optional(),
  time: z.number().finite().optional(),
  timeLabel: z.string().max(40).optional(),
  lanes: z.array(nodeLaneSchema).min(1).optional(),
});

export const commentCreateSchema = z.object({
  body: z.string().trim().min(1, 'Le commentaire est vide').max(4000),
  quote: z.string().max(600).default(''),
});

export const commentUpdateSchema = z.object({
  body: z.string().trim().min(1, 'Le commentaire est vide').max(4000).optional(),
  resolved: z.boolean().optional(),
});

export const prefsSchema = z.object({
  theme: z.enum(['light', 'dark', 'system']).optional(),
  notesPanelWidth: z.number().int().min(320).max(720).optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type AdminUserCreateInput = z.input<typeof adminUserCreateSchema>;
export type CommentCreateInput = z.input<typeof commentCreateSchema>;
export type CommentUpdateInput = z.infer<typeof commentUpdateSchema>;
export type ContentSaveInput = z.infer<typeof contentSaveSchema>;
