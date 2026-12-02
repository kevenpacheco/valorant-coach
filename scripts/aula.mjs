// O Gemini assiste uma aula do YouTube e extrai os conceitos para conhecimento/aulas/.
// Uso: npm run aula -- <url-do-youtube>
// Obs.: o vídeo precisa ser público. Aulas muito longas (> ~45 min) podem estourar o plano grátis.
import { writeFileSync } from 'node:fs';
import { caminho, garantirPasta, fail } from './lib/config.mjs';
import { gerarJSON } from './lib/gemini.mjs';

const CATEGORIAS = ['mira', 'movimentacao', 'posicionamento', 'decisao', 'utilitario', 'economia', 'comunicacao', 'mentalidade', 'agente'];

const SCHEMA = {
  type: 'object',
  properties: {
    titulo: { type: 'string' },
    canal: { type: 'string', description: 'Nome do canal/professor, se aparecer no vídeo; senão "desconhecido".' },
    idioma: { type: 'string' },
    resumo: { type: 'string', description: '2 a 4 frases em português.' },
    nivel: { type: 'string', description: 'Para qual faixa de rank a aula é mais útil.' },
    agentes: { type: 'array', items: { type: 'string' }, description: 'Agentes citados especificamente (vazio se a aula é geral).' },
    conceitos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          nome: { type: 'string', description: 'Nome curto do conceito, em português.' },
          categoria: { type: 'string', enum: CATEGORIAS },
          explicacao: { type: 'string', description: 'O que é e por que funciona, nas palavras do professor, em português.' },
          como_aplicar: { type: 'string', description: 'Passos práticos para aplicar em partida.' },
          erros_comuns: { type: 'string', description: 'Como o erro aparece numa gravação (o que dá para observar).' },
          treino: { type: 'string', description: 'Exercício sugerido pelo professor, se houver; senão string vazia.' },
          timestamp: { type: 'string', description: 'MM:SS onde o conceito é explicado na aula.' },
        },
        required: ['nome', 'categoria', 'explicacao', 'como_aplicar', 'erros_comuns', 'treino', 'timestamp'],
      },
    },
  },
  required: ['titulo', 'canal', 'idioma', 'resumo', 'nivel', 'agentes', 'conceitos'],
};

const PROMPT = `Você é um analista de Valorant montando uma base de conhecimento para um coach de IA.
Assista esta aula inteira (imagem e áudio) e extraia TODOS os conceitos ensináveis: técnicas de mira e movimentação,
posicionamento, tomada de decisão, uso de utilitário, economia, comunicação, mentalidade e dicas específicas de agentes.

Regras:
- Escreva tudo em português do Brasil, mesmo que a aula seja em inglês.
- Seja fiel ao que o professor ensina; não invente conceitos que não estão na aula.
- Em "erros_comuns", descreva como o erro APARECE numa gravação em primeira pessoa (ex.: "mira apontada para o chão ao virar a quina"),
  porque outro modelo vai usar isso para reconhecer o erro em partidas.
- Prefira conceitos concretos e acionáveis a frases genéricas.`;

function slug(texto) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

function idDoYoutube(url) {
  const m = url.match(/(?:v=|youtu\.be\/|shorts\/|live\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

const url = process.argv[2];
if (!url || !idDoYoutube(url)) fail('Uso: npm run aula -- <url-do-youtube>');

console.log(`Gemini assistindo a aula ${url} ...`);
const { dados: aula, modelo, uso } = await gerarJSON({
  contents: [{ role: 'user', parts: [{ fileData: { fileUri: url } }, { text: PROMPT }] }],
  schema: SCHEMA,
});

const id = idDoYoutube(url);
const arquivo = caminho('conhecimento', 'aulas', `${slug(aula.titulo) || 'aula'}-${id}.md`);
garantirPasta(caminho('conhecimento', 'aulas'));

const linkEm = (ts) => {
  const p = String(ts).split(':').map(Number);
  const s = p.reduce((a, n) => a * 60 + n, 0);
  return Number.isFinite(s) ? `${url}${url.includes('?') ? '&' : '?'}t=${s}` : url;
};

let md = `---
fonte: ${url}
canal: ${aula.canal}
titulo: ${aula.titulo}
idioma: ${aula.idioma}
nivel: ${aula.nivel}
agentes: [${aula.agentes.join(', ')}]
processado_em: ${new Date().toISOString().slice(0, 10)}
modelo: ${modelo}
---

# ${aula.titulo}

${aula.resumo}
`;
for (const c of aula.conceitos) {
  md += `
## ${c.nome}
*Categoria:* ${c.categoria} · *Na aula:* [${c.timestamp}](${linkEm(c.timestamp)})

${c.explicacao}

**Como aplicar:** ${c.como_aplicar}

**Como o erro aparece na gravação:** ${c.erros_comuns}
${c.treino ? `\n**Treino:** ${c.treino}\n` : ''}`;
}
writeFileSync(arquivo, md);

console.log(`✔ ${aula.conceitos.length} conceitos → ${arquivo}`);
if (uso) console.log(`  tokens: ${uso.promptTokenCount?.toLocaleString('pt-BR')} entrada / ${uso.candidatesTokenCount?.toLocaleString('pt-BR')} saída (${modelo})`);
