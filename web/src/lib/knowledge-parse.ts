import { CATEGORIES } from './categories.ts';
import type {
  ChecklistItem,
  KnowledgeAgent,
  KnowledgeBase,
  KnowledgeLesson,
  KnowledgeSource,
  Principle,
} from './types.ts';

/** Papéis na ordem em que aparecem na lista de agentes. */
export const ROLES = ['Controlador', 'Iniciador', 'Sentinela', 'Duelista'] as const;

const ID_PATTERN = /\b[A-Z]+-\d{2}\b/g;
const LINK_PATTERN = /\[([^\]]+)\]\(([^)]+)\)/g;

function stripMarkdown(text: string): string {
  return text.replace(/\*\*/g, '').replace(/\s+/g, ' ').trim();
}

function capitalize(text: string): string {
  return text.charAt(0).toLocaleUpperCase('pt-BR') + text.slice(1);
}

/** A primeira frase da regra (o resumo de uma linha). "ex.:" não termina frase porque o ponto vem colado nos dois-pontos. */
export function firstSentence(text: string): string {
  const end = text.search(/[.!?](\s|$)/);
  return end === -1 ? text : text.slice(0, end + 1);
}

/** O id do vídeo do YouTube de um link (`watch?v=ID&t=...` ou `youtu.be/ID`). */
export function videoId(url: string): string | undefined {
  return /[?&]v=([\w-]{6,})/.exec(url)?.[1] ?? /youtu\.be\/([\w-]{6,})/.exec(url)?.[1];
}

/** "mm:ss" de um link `&t=<segundos>`; sem `t`, o vídeo todo (sem tempo). */
function timeLabel(url: string): string | undefined {
  const seconds = /[?&]t=(\d+)/.exec(url)?.[1];
  if (seconds === undefined) return undefined;
  const total = Number(seconds);
  const pad = (n: number) => String(n).padStart(2, '0');
  return total >= 3600 ? `${Math.floor(total / 3600)}:${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}` : `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

/**
 * Lê o trecho `*Fontes:* [canal – Aula @ 19:30](url), [@ 01:56](url)`. O segundo link, que só traz o tempo,
 * é da mesma Aula do anterior. Tudo o que não for link (ex.: "(ver DEC-10)") é ignorado.
 */
export function parseSources(text: string): KnowledgeSource[] {
  const sources: KnowledgeSource[] = [];
  let lesson = '';
  for (const [, label, url] of text.matchAll(LINK_PATTERN)) {
    if (!label || !url) continue;
    const [name] = label.split(/\s@\s|^@\s/);
    if (name?.trim()) lesson = name.trim().replace(/\s[–-]\s/, ' · ');
    const time = timeLabel(url);
    sources.push({ lesson, time: time ?? '', url, videoId: videoId(url) });
  }
  return sources;
}

/** Os rótulos de trecho que vêm depois da regra: "Na gravação", "Na gravação (com áudio)" e "Nos dados". */
const SECTION_MARKER = /\*(Na gravação[^*:]*|Nos dados):\*/g;

export function parsePrinciples(markdown: string): Principle[] {
  const principles: Principle[] = [];
  for (const line of markdown.split('\n')) {
    const head = /^- \*\*([A-Z]+-\d{2}) — (.+?)\*\*: (.*)$/.exec(line);
    if (!head) continue;
    const [, id, name, rest] = head as unknown as [string, string, string, string];
    const prefix = id.split('-')[0];
    const category = CATEGORIES.find((entry) => entry.prefix === prefix)?.category;
    if (!category) continue;

    const sourcesAt = rest.indexOf('*Fontes:*');
    const body = (sourcesAt === -1 ? rest : rest.slice(0, sourcesAt)).replace(/\*\(semente\)\*/g, '');
    const sources = sourcesAt === -1 ? [] : parseSources(rest.slice(sourcesAt));

    const markers = [...body.matchAll(SECTION_MARKER)];
    const ruleEnd = markers[0]?.index ?? body.length;
    const rule = stripMarkdown(body.slice(0, ruleEnd));
    const sections = markers.map((marker, index) => {
      const start = marker.index + marker[0].length;
      const end = markers[index + 1]?.index ?? body.length;
      return { label: marker[1]!.trim(), text: capitalize(stripMarkdown(body.slice(start, end))) };
    });

    principles.push({
      id,
      category,
      name,
      rule: capitalize(rule),
      summary: capitalize(firstSentence(rule)),
      sections,
      sources,
      lessonCount: new Set(sources.map((source) => source.videoId ?? source.lesson)).size,
    });
  }
  return principles;
}

/**
 * Os checklists por papel. O título do item é o primeiro trecho em negrito (ou, sem negrito, o item todo);
 * os Princípios são os ids entre parênteses e as Aulas vêm de `*Fontes:*`.
 */
export function parseAgents(markdown: string): KnowledgeAgent[] {
  const section = markdown.split(/^## Checklists por papel$/m)[1] ?? '';
  const agents: KnowledgeAgent[] = [];
  let current: KnowledgeAgent | undefined;

  for (const line of section.split('\n')) {
    const heading = /^### (.+?) — (.+)$/.exec(line);
    if (heading) {
      current = { name: heading[2]!.trim(), role: heading[1]!.trim(), unreliable: false, items: [] };
      agents.push(current);
      continue;
    }
    if (!current) continue;
    if (line.startsWith('> ') && /pouco confiável/i.test(line)) {
      current.unreliable = true;
      continue;
    }
    if (line.startsWith('- ')) current.items.push(parseChecklistItem(line.slice(2)));
  }
  return agents;
}

function parseChecklistItem(text: string): ChecklistItem {
  const sourcesAt = text.indexOf('*Fontes:*');
  const sources = sourcesAt === -1 ? [] : parseSources(text.slice(sourcesAt));
  let body = sourcesAt === -1 ? text : text.slice(0, sourcesAt);

  // "*Na gravação:* ..." é do Princípio, não do checklist: o desenho mostra só o que fazer.
  const recording = body.search(/\*Na gravação[^*:]*:\*/);
  if (recording !== -1) body = body.slice(0, recording);

  // Ids entre parênteses viram etiquetas, como "(UTIL-01)" ou "(POS-07, DEC-10)".
  const principles: string[] = [];
  body = body.replace(/\s*\(((?:[A-Z]+-\d{2}(?:,\s*)?)+)\)/g, (_, ids: string) => {
    principles.push(...(ids.match(ID_PATTERN) ?? []));
    return '';
  });

  // O título é o trecho em negrito. Um prefixo curto antes dele faz parte do título ("Smokes no **timing da entrada**").
  const bold = /^(.{0,30}?)\*\*(.+?)\*\*(.*)$/.exec(body.trim());
  // Negrito de uma palavra solta no meio da frase ("**Varie** onde joga a flecha") não é título: trata como item sem negrito.
  const isTitle = bold !== null && (/\s/.test(bold[2]!.trim()) || bold[3]!.startsWith(':') || bold[3]!.startsWith(' ('));
  // Item sem negrito: o começo até o primeiro ":" ou ";" faz de título (ou a frase toda, se não houver).
  if (!bold || !isTitle) {
    const plain = stripMarkdown(body).replace(/^[:,.\s]+/, '');
    const cut = plain.search(/[:;]/);
    const [head, tail] = cut === -1 ? [plain, ''] : [plain.slice(0, cut), plain.slice(cut + 1)];
    return {
      title: capitalize(head.trim().replace(/\.$/, '')),
      description: capitalize(tail.trim()),
      principles: unique(principles),
      sources,
    };
  }

  const title = stripMarkdown(`${bold[1]}${bold[2]}`).replace(/[:,]$/, '');
  const description = stripMarkdown(bold[3]!).replace(/^[:,.\s]+/, '');
  return { title: capitalize(title), description: capitalize(description), principles: unique(principles), sources };
}

function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}

/** Os nomes de canal mudam de um vídeo para o outro ("FRTTT", "FRTT", "LOUD Saadhak"); a tela mostra um nome só. */
export function channelName(raw: string): string {
  const name = raw.trim();
  if (/^frtt+$/i.test(name)) return 'frttt';
  if (/saadhak/i.test(name)) return 'Saadhak';
  return name;
}

/** O frontmatter simples (`chave: valor`) de uma Aula. Listas vêm como `[a, b]`. */
export function parseLesson(markdown: string, principles: Principle[]): KnowledgeLesson | undefined {
  const front = /^---\n([\s\S]*?)\n---/.exec(markdown)?.[1];
  if (!front) return undefined;
  const fields = Object.fromEntries(
    front.split('\n').flatMap((line) => {
      const match = /^(\w+):\s*(.*)$/.exec(line);
      return match ? [[match[1]!, match[2]!.trim()]] : [];
    }),
  );
  const url = fields.fonte;
  const title = fields.titulo;
  if (!url || !title) return undefined;

  const id = videoId(url);
  const agents = (fields.agentes ?? '')
    .replace(/^\[|\]$/g, '')
    .split(',')
    .map((agent) => agent.trim())
    .filter(Boolean);

  return {
    id: id ?? url,
    title,
    url,
    channel: fields.canal && fields.canal !== 'desconhecido' ? channelName(fields.canal) : null,
    agents,
    readOn: fields.processado_em ?? '',
    // O modelo "lite" lê pior: o que sai dele precisa de conferência antes de virar Erro grave.
    unreliable: /lite/i.test(fields.modelo ?? ''),
    principles: id ? principles.filter((principle) => principle.sources.some((source) => source.videoId === id)).map((principle) => principle.id) : [],
  };
}

/** Mais recentes primeiro; no mesmo dia, em ordem alfabética. */
function byReadDate(a: KnowledgeLesson, b: KnowledgeLesson) {
  return b.readOn.localeCompare(a.readOn) || a.title.localeCompare(b.title, 'pt-BR');
}

export function parseKnowledge(principlesMarkdown: string, lessonFiles: string[]): KnowledgeBase {
  const principles = parsePrinciples(principlesMarkdown);
  const lessons = lessonFiles
    .map((file) => parseLesson(file, principles))
    .filter((lesson): lesson is KnowledgeLesson => lesson !== undefined)
    .sort(byReadDate);
  return { principles, agents: parseAgents(principlesMarkdown), lessons };
}
