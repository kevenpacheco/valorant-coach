import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { channelName, firstSentence, parseAgents, parseKnowledge, parsePrinciples, parseSources, ROLES } from './knowledge-parse.ts';

const root = new URL('../../../../conhecimento/', import.meta.url);
const principlesMarkdown = readFileSync(new URL('principios.md', root), 'utf8');
const lessonFiles = readdirSync(new URL('aulas/', root)).map((name) => readFileSync(new URL(`aulas/${name}`, root), 'utf8'));
const base = parseKnowledge(principlesMarkdown, lessonFiles);
const principle = (id: string) => base.principles.find((item) => item.id === id)!;
const agent = (name: string) => base.agents.find((item) => item.name === name)!;

describe('base real', () => {
  it('lê todos os Princípios, checklists e Aulas', () => {
    expect(base.principles).toHaveLength(principlesMarkdown.match(/^- \*\*[A-Z]+-\d{2} — /gm)!.length);
    expect(base.lessons).toHaveLength(lessonFiles.length);
    expect(base.agents.length).toBeGreaterThan(0);
  });

  it('não deixa marcação markdown nem ids repetidos nos textos', () => {
    const ids = base.principles.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const texts = [
      ...base.principles.flatMap((item) => [item.name, item.rule, item.summary, ...item.sections.map((section) => section.text)]),
      ...base.agents.flatMap((item) => item.items.flatMap((entry) => [entry.title, entry.description])),
    ];
    for (const text of texts) expect(text, text).not.toMatch(/\*|\]\(|\(semente\)/);
  });

  it('todo Princípio tem regra e resumo de uma frase', () => {
    for (const item of base.principles) {
      expect(item.rule, item.id).not.toBe('');
      expect(item.summary, item.id).not.toBe('');
      expect(item.rule.startsWith(item.summary), item.id).toBe(true);
    }
  });

  it('os papéis dos checklists são os conhecidos', () => {
    for (const item of base.agents) expect(ROLES, item.name).toContain(item.role);
  });

  it('todo Princípio e checklist citado existe', () => {
    const ids = new Set(base.principles.map((item) => item.id));
    for (const item of base.agents.flatMap((entry) => entry.items)) {
      for (const id of item.principles) expect(ids.has(id), id).toBe(true);
    }
    for (const lesson of base.lessons) for (const id of lesson.principles) expect(ids.has(id), id).toBe(true);
  });
});

describe('parsePrinciples', () => {
  it('separa regra, "Na gravação" e Aulas', () => {
    const mira = principle('MIRA-01');
    expect(mira.name).toBe('Mira na altura da cabeça');
    expect(mira.category).toBe('aim');
    expect(mira.summary).toMatch(/^A mira fica sempre na linha da cabeça de um inimigo em pé, inclusive andando, subindo rampas e escadas\.$/);
    expect(mira.sections.map((section) => section.label)).toEqual(['Na gravação']);
    expect(mira.sections[0]!.text).toMatch(/^Mira apontada para o chão/);
    expect(mira.lessonCount).toBe(5);
    expect(mira.sources[0]).toMatchObject({ lesson: 'frttt · Do Básico ao Radiante Ep. 01', time: '19:30' });
  });

  it('conta Aulas diferentes, não minutos: dois minutos da mesma Aula valem uma', () => {
    expect(principle('DEC-09').sources.length).toBe(4);
    expect(principle('DEC-09').lessonCount).toBe(2);
    expect(principle('DEC-08').lessonCount).toBe(2);
  });

  it('Princípio sem fonte não tem Aula', () => {
    expect(principle('DEC-01').lessonCount).toBe(0);
    expect(principle('DEC-01').sources).toEqual([]);
  });

  it('ignora o que vem depois da última fonte e a marca de semente', () => {
    expect(principle('POS-05').sources).toHaveLength(1);
    expect(principle('POS-05').rule).not.toContain('semente');
  });

  it('guarda "Nos dados" como trecho próprio', () => {
    expect(principle('POS-02').sections.map((section) => section.label)).toEqual(['Nos dados']);
  });

  it('divide as categorias como o desenho: 5, 7, 7, 12, 5, 2 e 3', () => {
    const count = (category: string) => base.principles.filter((item) => item.category === category).length;
    expect(['aim', 'movement', 'positioning', 'decision', 'utility', 'economy', 'communication'].map(count)).toEqual([5, 7, 7, 12, 5, 2, 3]);
  });
});

describe('firstSentence', () => {
  it('não corta em "ex.:"', () => {
    expect(firstSentence('em desvantagem (ex.: 1x3 com pouco tempo), salve a arma. Outra frase.')).toBe(
      'em desvantagem (ex.: 1x3 com pouco tempo), salve a arma.',
    );
  });

  it('devolve o texto todo quando não há ponto final', () => {
    expect(firstSentence('sem ponto')).toBe('sem ponto');
  });
});

describe('parseSources', () => {
  it('um link só com o tempo herda a Aula do anterior', () => {
    const sources = parseSources('*Fontes:* [Saadhak – Clutch @ 04:27](https://www.youtube.com/watch?v=abc123xyz&t=267), [@ 01:56](https://www.youtube.com/watch?v=abc123xyz&t=116)');
    expect(sources.map(({ lesson, time }) => [lesson, time])).toEqual([
      ['Saadhak · Clutch', '04:27'],
      ['Saadhak · Clutch', '01:56'],
    ]);
  });
});

describe('parseAgents', () => {
  it('agrupa os 11 agentes por papel, na ordem do arquivo', () => {
    expect(base.agents.map((item) => item.name)).toEqual([
      'Omen', 'Sova', 'Cypher', 'Astra', 'Jett', 'Breach', 'Killjoy', 'Chamber', 'Fade', 'Viper', 'Neon',
    ]);
  });

  it('marca como pouco confiável só quem tem o aviso', () => {
    expect(base.agents.filter((item) => item.unreliable).map((item) => item.name)).toEqual(['Astra', 'Jett', 'Chamber']);
  });

  it('tira o título em negrito, o id entre parênteses e a fonte do texto', () => {
    const [timing, manto, , eco, , , passos] = agent('Omen').items;
    expect(timing).toMatchObject({ title: 'Smokes no timing da entrada', principles: ['UTIL-01'] });
    expect(timing!.description).toBe('Cortando os ângulos que o time vai enfrentar; nem cedo (somem antes da entrada), nem tarde.');
    expect(manto!.title).toBe('Manto Sombrio (E)');
    expect(manto!.description).toMatch(/^Posicione com a visão sombria/);
    expect(manto!.sources.map((source) => source.time)).toEqual(['14:13', '04:16']);
    expect(eco).toMatchObject({ title: 'Contra eco', principles: ['DEC-03'], sources: [] });
    expect(passos).toMatchObject({ title: 'Passos Tenebrosos (C)', principles: ['POS-03'] });
  });

  it('vários ids no mesmo parêntese viram várias etiquetas', () => {
    const fechar = agent('Omen').items.find((item) => item.title === 'Fechar o mapa na defesa')!;
    expect(fechar.principles).toEqual(['POS-07', 'DEC-10']);
    expect(fechar.sources).toHaveLength(2);
  });

  it('negrito de uma palavra no meio da frase não vira título', () => {
    const varie = agent('Sova').items.find((item) => item.title.startsWith('Varie'))!;
    expect(varie.title).toBe('Varie onde joga a flecha a cada round');
    expect(varie.principles).toEqual(['DEC-07']);
  });

  it('item sem negrito usa a frase como título', () => {
    const guarde = agent('Omen').items.find((item) => item.title.startsWith('Guarde uma smoke'))!;
    expect(guarde.title).toBe('Guarde uma smoke para pós-plant/retake quando possível');
    expect(guarde.description).toBe('');
  });

  it('não leva "Na gravação" para o checklist', () => {
    for (const item of base.agents.flatMap((entry) => entry.items)) expect(item.description).not.toMatch(/Na gravação/);
  });

  it('sem a seção, não há agentes', () => {
    expect(parseAgents('# Princípios\n')).toEqual([]);
  });
});

describe('Aulas', () => {
  it('tem 22 Aulas, as mais novas primeiro', () => {
    const dates = base.lessons.map((lesson) => lesson.readOn);
    expect(dates).toEqual([...dates].sort().reverse());
    expect(base.lessons[0]!.readOn).toBe('2026-12-09');
  });

  it('liga a Aula aos Princípios pelo vídeo', () => {
    const sova = base.lessons.find((lesson) => lesson.title.startsWith('Análise de Sova'))!;
    expect(sova.principles).toEqual(['MIRA-01', 'MIRA-03', 'MOV-04', 'UTIL-01', 'UTIL-03']);
    const chamber = base.lessons.find((lesson) => lesson.title.startsWith('Aulas de Chamber'))!;
    expect(chamber.principles).toEqual([]);
  });

  it('entende o link curto youtu.be', () => {
    const clutch = base.lessons.find((lesson) => lesson.title.startsWith('Como Ganhar Clutch'))!;
    expect(clutch.principles).toEqual(['POS-01', 'POS-04', 'DEC-08']);
  });

  it('lida pelo modelo lite é pouco confiável', () => {
    expect(base.lessons.filter((lesson) => lesson.unreliable)).toHaveLength(9);
  });

  it('canal desconhecido fica nulo e o resto usa um nome só', () => {
    expect(base.lessons.find((lesson) => lesson.title.startsWith('Aulas de Chamber'))!.channel).toBeNull();
    expect(new Set(base.lessons.map((lesson) => lesson.channel))).toEqual(new Set(['Saadhak', 'frttt', null]));
  });

  it('lista os agentes da Aula', () => {
    expect(base.lessons.find((lesson) => lesson.title.startsWith('Guia completo'))!.agents).toEqual(['Omen']);
  });
});

describe('channelName', () => {
  it('unifica as grafias', () => {
    expect(['FRTTT', 'FRTT', 'frttt', 'LOUD Saadhak', 'Saadhak', 'Outro'].map(channelName)).toEqual([
      'frttt', 'frttt', 'frttt', 'Saadhak', 'Saadhak', 'Outro',
    ]);
  });
});
