// Lista os modelos Gemini disponíveis para a sua chave.
// Uso: npm run modelos
import { ai, listaModelos } from './lib/gemini.mjs';

const configurados = new Set(listaModelos());
const pager = await ai().models.list();
const linhas = [];
for await (const m of pager) {
  const id = m.name.replace(/^models\//, '');
  if (!/gemini/i.test(id)) continue;
  linhas.push(`${configurados.has(id) ? '★' : ' '} ${id}${m.inputTokenLimit ? `  (contexto: ${m.inputTokenLimit.toLocaleString('pt-BR')} tokens)` : ''}`);
}
console.log(linhas.sort().join('\n'));
console.log('\n★ = está em GEMINI_MODEL. Limites do plano grátis por modelo: https://aistudio.google.com (aba de uso/limites).');
