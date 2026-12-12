import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { requireUser } from '../auth.ts';
import type { AppContext } from '../context.ts';
import { ROOT } from '../env.ts';
import { json } from '../http.ts';
import { parseKnowledge } from '@/lib/knowledge-parse.ts';

const KNOWLEDGE_DIR = path.join(/*turbopackIgnore: true*/ ROOT, 'conhecimento');

/** Reads the Knowledge Base markdown files (git is the source of truth) and parses them. */
export async function getKnowledge(request: Request, ctx: AppContext) {
  const user = await requireUser(request, ctx);
  if (user instanceof Response) return user;

  const principles = await readFile(path.join(KNOWLEDGE_DIR, 'principios.md'), 'utf8');
  const lessonsDir = path.join(KNOWLEDGE_DIR, 'aulas');
  const names = (await readdir(lessonsDir)).filter((n) => n.endsWith('.md')).sort();
  const lessons = await Promise.all(names.map((n) => readFile(path.join(lessonsDir, n), 'utf8')));
  return json(parseKnowledge(principles, lessons));
}
