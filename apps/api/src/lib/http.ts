import type { FastifyReply } from 'fastify';
import { ZodError, type ZodType } from 'zod';

export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = 'Introuvable') => new HttpError(404, 'NOT_FOUND', what);
export const forbidden = (msg = 'Accès refusé') => new HttpError(403, 'FORBIDDEN', msg);
export const badRequest = (msg: string, code = 'BAD_REQUEST', details?: unknown) =>
  new HttpError(400, code, msg, details);

export function parse<T>(schema: ZodType<T>, data: unknown): T {
  const r = schema.safeParse(data);
  if (!r.success) throw badRequest('Données invalides', 'VALIDATION', r.error.issues);
  return r.data;
}

export function sendError(reply: FastifyReply, err: unknown) {
  if (err instanceof HttpError) {
    return reply.status(err.status).send({ error: err.code, message: err.message, details: err.details });
  }
  if (err instanceof ZodError) {
    return reply.status(400).send({ error: 'VALIDATION', message: 'Données invalides', details: err.issues });
  }
  const e = err as { statusCode?: number; message?: string; code?: string };
  if (e?.statusCode && e.statusCode < 500) {
    return reply.status(e.statusCode).send({ error: e.code ?? 'ERROR', message: e.message });
  }
  reply.log.error(err);
  return reply.status(500).send({ error: 'INTERNAL', message: 'Erreur interne' });
}
