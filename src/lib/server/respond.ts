import { ZodError } from 'zod';
import { Refusal, SetupError } from './db';

/** Turns a failure into a JSON error the page can show; unexpected ones are logged with a generic message. */
export function failure(error: unknown, fallback: string, what: string): Response {
  if (error instanceof Refusal) return Response.json({ error: error.message }, { status: 409 });
  if (error instanceof ZodError) return Response.json({ error: error.issues[0]?.message ?? 'Check those details.' }, { status: 400 });
  if (error instanceof SetupError) return Response.json({ error: error.message }, { status: 500 });
  console.error(what, error);
  return Response.json({ error: fallback }, { status: 500 });
}

export const readJson = (request: Request) => request.json().catch(() => null);
