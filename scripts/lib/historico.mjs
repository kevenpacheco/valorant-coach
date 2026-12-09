// Histórico estruturado das partidas analisadas (historico.json) e as seções do perfil.md geradas dele.
// O código faz as contas (recorrência, tendência, médias); o modelo só diz quais erros e pontos fortes viu.
//
// historico.json:
// {
//   "versao": 1,
//   "catalogo": { "erros": { "E1": { "nome", "principios": [] } }, "fortes": { "F1": { ... } } },
//   "partidas": [{ id, pasta, data, inicio, mapa, agente, resultado, placar, kda, acs, adr, hs_pct,
//                  first_deaths, mortes, mortes_trocadas, mortes_isoladas, analise, relatorio, foco,
//                  erros: [{ id, detalhe, principios }], fortes: [{ id, detalhe, principios }] }]
// }
//
// achados.json (escrito por quem analisou, Claude ou Gemini, em partidas/<pasta>/):
// { "analise": "claude" | "gemini", "relatorio": "relatorio.md", "foco": "...",
//   "erros":  [{ "id": "E1" | "novo", "nome": "nome curto, sem números (se novo)", "detalhe": "o que houve nesta partida", "principios": ["POS-02"] }],
//   "fortes": [{ "id": "F1" | "novo", "nome": "...", "detalhe": "...", "principios": [] }] }

export const HISTORICO_VAZIO = () => ({ versao: 1, catalogo: { erros: {}, fortes: {} }, partidas: [] });

const TIPOS = { erros: 'E', fortes: 'F' };

/** Data local (dd/mm/aaaa) de um instante ISO. */
export const dataLocal = (iso) => new Date(iso).toLocaleDateString('pt-BR');

/** Registra (ou substitui, se já existir) uma partida no histórico. Não altera o objeto recebido. */
export function registrarPartida(historico, { dados, achados, pasta, idsValidos }) {
  const h = structuredClone(historico ?? HISTORICO_VAZIO());
  h.catalogo ??= { erros: {}, fortes: {} };
  const limparPrincipios = (lista) => [...new Set((lista ?? []).filter((id) => !idsValidos || idsValidos.has(id)))];

  // Reanálise da mesma partida: sai a versão antiga e o que só ela usava no catálogo.
  h.partidas = h.partidas.filter((x) => x.id !== dados.partida.id);
  for (const tipo of Object.keys(TIPOS)) {
    const usados = new Set(h.partidas.flatMap((p) => p[tipo].map((x) => x.id)));
    for (const id of Object.keys(h.catalogo[tipo] ?? {})) if (!usados.has(id)) delete h.catalogo[tipo][id];
  }

  const itens = {};
  for (const tipo of Object.keys(TIPOS)) {
    const cat = (h.catalogo[tipo] ??= {});
    itens[tipo] = [];
    for (const a of achados[tipo] ?? []) {
      const principios = limparPrincipios(a.principios);
      let id = cat[a.id] ? a.id : null;
      if (!id) {
        const n = Math.max(0, ...Object.keys(cat).map((k) => Number(k.slice(1)) || 0)) + 1;
        id = `${TIPOS[tipo]}${n}`;
        cat[id] = { nome: (a.nome || a.detalhe || 'sem nome').trim(), principios: [] };
      }
      cat[id].principios = [...new Set([...cat[id].principios, ...principios])];
      if (itens[tipo].some((x) => x.id === id)) continue; // o mesmo erro duas vezes na partida conta uma
      itens[tipo].push({ id, detalhe: (a.detalhe ?? '').trim(), principios });
    }
  }

  const eu = dados.eu;
  const p = dados.partida;
  const entrada = {
    id: p.id, pasta, data: dataLocal(p.inicio), inicio: p.inicio, mapa: p.mapa, agente: eu.agente,
    resultado: p.resultado, placar: p.placar, kda: eu.kda, acs: eu.acs, adr: eu.adr, hs_pct: eu.hs_pct,
    first_deaths: eu.first_deaths, mortes: eu.mortes, mortes_trocadas: eu.mortes_trocadas, mortes_isoladas: eu.mortes_isoladas,
    analise: achados.analise ?? 'desconhecida', relatorio: `${pasta}/${achados.relatorio ?? 'relatorio.md'}`,
    foco: (achados.foco ?? '').trim(), erros: itens.erros, fortes: itens.fortes,
  };
  h.partidas.push(entrada);
  h.partidas.sort((a, b) => String(a.inicio).localeCompare(String(b.inicio)));
  return h;
}

/** Recorrência de cada item do catálogo: em quais partidas apareceu, última vez e tendência. */
export function recorrencia(historico, tipo) {
  const P = historico.partidas;
  const total = P.length;
  const lista = [];
  for (const [id, item] of Object.entries(historico.catalogo?.[tipo] ?? {})) {
    const idx = P.map((p, i) => (p[tipo].some((x) => x.id === id) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) continue;
    const ultima = idx.at(-1);
    const naUltima = ultima === total - 1;
    let seguidas = 0;
    for (let i = total - 1; i >= 0 && P[i][tipo].some((x) => x.id === id); i--) seguidas++;
    let tendencia;
    if (total === 1) tendencia = 'primeira análise';
    else if (!naUltima) tendencia = `${tipo === 'erros' ? 'melhorou: ' : ''}não apareceu nas últimas ${total - 1 - ultima}`;
    else if (idx.length === 1) tendencia = 'novo';
    else if (seguidas >= 2) tendencia = `repetiu (${seguidas} seguidas)`;
    else tendencia = 'voltou';
    const ultimoDetalhe = P[ultima][tipo].find((x) => x.id === id).detalhe;
    lista.push({ id, ...item, partidas: idx.length, total, ultima: P[ultima], naUltima, tendencia, ultimoDetalhe });
  }
  return lista.sort((a, b) => Number(b.naUltima) - Number(a.naUltima) || b.partidas - a.partidas || a.id.localeCompare(b.id, undefined, { numeric: true }));
}

/** Médias das últimas n partidas. */
export function medias(historico, n = 5) {
  const P = historico.partidas.slice(-n);
  if (!P.length) return null;
  const media = (f) => P.reduce((s, p) => s + (Number(f(p)) || 0), 0) / P.length;
  const kda = [0, 1, 2].map((i) => Math.round(media((p) => String(p.kda).split('/')[i])));
  return {
    partidas: P.length,
    kda: kda.join('/'),
    acs: Math.round(media((p) => p.acs)),
    adr: Math.round(media((p) => p.adr)),
    hs_pct: Math.round(media((p) => p.hs_pct)),
    first_deaths: Math.round(media((p) => p.first_deaths) * 10) / 10,
    trocadas: `${P.reduce((s, p) => s + (p.mortes_trocadas ?? 0), 0)}/${P.reduce((s, p) => s + (p.mortes ?? 0), 0)}`,
    isoladas: Math.round(media((p) => p.mortes_isoladas) * 10) / 10,
  };
}

const dec = (n) => String(n).replace('.', ',');
const quando = (p) => `${p.data} ${p.mapa}`;
const cel = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\n+/g, ' ');

/** Markdown das seções geradas do perfil, na ordem em que aparecem. */
export function secoesDoPerfil(historico) {
  const P = historico.partidas;
  const ultima = P.at(-1);
  const secoes = {};

  secoes['Foco atual'] = ultima?.foco
    ? `**${ultima.foco.replace(/^\*\*|\*\*$/g, '')}** (definido em ${ultima.data}, ${ultima.mapa})`
    : 'Ainda não definido: analise uma partida.';

  const erros = recorrencia(historico, 'erros');
  secoes['Erros recorrentes'] = erros.length
    ? ['| Erro | Princípio | Partidas em que apareceu | Última vez | Tendência |', '|---|---|---|---|---|',
      ...erros.map((e) => `| **${cel(e.nome)}**${e.ultimoDetalhe ? `: ${cel(e.ultimoDetalhe)}` : ''} | ${e.principios.join(', ')} | ${e.partidas} de ${e.total} | ${quando(e.ultima)} | ${e.tendencia} |`)].join('\n')
    : 'Nenhum ainda.';

  const fortes = recorrencia(historico, 'fortes');
  secoes['Pontos fortes'] = fortes.length
    ? fortes.map((f) => `- **${f.nome}**${f.ultimoDetalhe ? `: ${f.ultimoDetalhe}` : ''} (${quando(f.ultima)}; em ${f.partidas} de ${f.total} partidas${f.principios.length ? `; ${f.principios.join(', ')}` : ''}).`).join('\n')
    : 'Nenhum ainda.';

  const m = medias(historico);
  secoes['Médias (últimas 5 partidas)'] = m
    ? ['| KDA | ACS | ADR | HS% | First deaths/partida | Mortes isoladas/partida | Mortes trocadas |', '|---|---|---|---|---|---|---|',
      `| ${m.kda} (${m.partidas} ${m.partidas === 1 ? 'partida' : 'partidas'}) | ${m.acs} | ${m.adr} | ${m.hs_pct}% | ${dec(m.first_deaths)} | ${dec(m.isoladas)} | ${m.trocadas} |`].join('\n')
    : 'Sem partidas ainda.';

  secoes['Histórico'] = P.length
    ? ['| Data | Mapa | Agente | Resultado | KDA | Análise | Relatório |', '|---|---|---|---|---|---|---|',
      ...P.map((p) => `| ${p.data} | ${p.mapa} | ${p.agente} | ${p.resultado === 'vitória' ? 'Vitória' : p.resultado === 'derrota' ? 'Derrota' : p.resultado} ${p.placar} | ${p.kda} | ${p.analise} | [relatório](${p.relatorio}) |`)].join('\n')
    : 'Sem partidas ainda.';
  return secoes;
}

export const PERFIL_MODELO = `# Perfil do Jogador

## Quem é
- **Rank:** (preencha)
- **Agentes:** (preencha)
- **Objetivo:** (preencha)
`;

/**
 * Troca no perfil.md as seções geradas ("## <nome>" até o próximo "## ") e preserva as demais.
 * Seção gerada que não existe é acrescentada no fim, na ordem de `secoes`.
 */
export function aplicarSecoes(perfilMd, secoes) {
  let md = (perfilMd?.trim() ? perfilMd : PERFIL_MODELO).replace(/\r\n/g, '\n');
  for (const [nome, corpo] of Object.entries(secoes)) {
    const prefixo = nome.split(' (')[0]; // "Médias (últimas 5 partidas)" casa com qualquer "## Médias..."
    const bloco = `## ${nome}\n${corpo}\n`;
    const re = new RegExp(`^## ${prefixo.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}.*\\n[\\s\\S]*?(?=^## |(?![\\s\\S]))`, 'm');
    md = re.test(md) ? md.replace(re, `${bloco}\n`) : `${md.trimEnd()}\n\n${bloco}`;
  }
  return md.trimEnd() + '\n';
}

/** Lista dos erros e pontos fortes já registrados, para o modelo reaproveitar os ids. */
export function catalogoParaPrompt(historico) {
  const linhas = (tipo) => recorrencia(historico, tipo).map((x) => `- ${x.id}: ${x.nome} (${x.principios.join(', ') || 'sem id'}) · em ${x.partidas} de ${x.total} partidas · última vez ${quando(x.ultima)} · ${x.tendencia}`);
  const e = linhas('erros');
  const f = linhas('fortes');
  return `Erros recorrentes já registrados (contagem ANTES desta partida):\n${e.join('\n') || '- nenhum (primeira partida)'}\n\nPontos fortes já registrados:\n${f.join('\n') || '- nenhum'}`;
}
