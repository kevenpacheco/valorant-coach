import { lerTimestamp, formatarTimestamp } from './config.mjs';

/** Divide o vídeo em janelas com sobreposição; evita uma última janela minúscula. */
export function dividirEmJanelas(duracaoS, tamanhoS = 900, sobreposicaoS = 30) {
  const janelas = [];
  let inicio = 0;
  while (inicio < duracaoS) {
    const fim = Math.min(duracaoS, inicio + tamanhoS);
    janelas.push({ inicio, fim });
    if (fim >= duracaoS) break;
    inicio = fim - sobreposicaoS;
  }
  const ultima = janelas.at(-1);
  if (janelas.length > 1 && ultima.fim - ultima.inicio < 120) {
    janelas.pop();
    janelas.at(-1).fim = ultima.fim;
  }
  return janelas;
}

function timestampsDe(resultado) {
  const ts = [];
  for (const r of resultado.rounds ?? []) {
    ts.push(r.inicio_compra, r.inicio_acao, r.minha_morte);
    for (const e of r.eventos ?? []) ts.push(e.t);
    for (const o of r.observacoes ?? []) ts.push(o.t);
  }
  return ts.map(lerTimestamp).filter((s) => s !== null);
}

/**
 * Converte a resposta de uma janela para segundos do vídeo completo.
 * O Gemini às vezes conta o tempo a partir do início do trecho e às vezes do vídeo inteiro;
 * se a maioria dos timestamps já cai dentro da janela, eles são absolutos; senão, soma o início da janela.
 */
export function normalizarJanela(resultado, janela) {
  const ts = timestampsDe(resultado);
  const dentro = ts.filter((s) => s >= janela.inicio - 5 && s <= janela.fim + 5).length;
  const absoluto = janela.inicio === 0 || (ts.length > 0 && dentro / ts.length >= 0.7);
  const desloc = absoluto ? 0 : janela.inicio;
  const conv = (t) => {
    const s = lerTimestamp(t);
    return s === null ? null : s + desloc;
  };
  return {
    deslocamento_aplicado_s: desloc,
    notas_gerais: resultado.notas_gerais ?? '',
    rounds: (resultado.rounds ?? []).map((r) => ({
      numero: Number.isInteger(r.numero) && r.numero > 0 ? r.numero : 0,
      placar_no_hud: r.placar_no_hud ?? '',
      inicio_compra_s: conv(r.inicio_compra),
      inicio_acao_s: conv(r.inicio_acao),
      minha_morte_s: conv(r.minha_morte),
      eventos: (r.eventos ?? []).map((e) => ({ ...e, t_s: conv(e.t) })).filter((e) => e.t_s !== null),
      observacoes: (r.observacoes ?? []).map((o) => ({ ...o, t_s: conv(o.t) })).filter((o) => o.t_s !== null),
    })),
  };
}

function semDuplicatas(itens, chave) {
  const vistos = new Set();
  return itens
    .sort((a, b) => a.t_s - b.t_s)
    .filter((i) => {
      const k = chave(i);
      if (vistos.has(k)) return false;
      vistos.add(k);
      return true;
    });
}

const primeiroValido = (...vals) => vals.find((v) => v !== null && v !== undefined) ?? null;

/** Junta os rounds de todas as janelas (um round pode aparecer em duas por causa da sobreposição). */
export function mesclarJanelas(janelasNormalizadas) {
  const porRound = new Map();
  for (const j of janelasNormalizadas) {
    for (const r of j.rounds) {
      const atual = porRound.get(r.numero);
      if (!atual) {
        porRound.set(r.numero, { ...r, eventos: [...r.eventos], observacoes: [...r.observacoes] });
        continue;
      }
      atual.placar_no_hud ||= r.placar_no_hud;
      atual.inicio_compra_s = primeiroValido(atual.inicio_compra_s, r.inicio_compra_s);
      atual.inicio_acao_s = primeiroValido(atual.inicio_acao_s, r.inicio_acao_s);
      atual.minha_morte_s = primeiroValido(atual.minha_morte_s, r.minha_morte_s);
      atual.eventos.push(...r.eventos);
      atual.observacoes.push(...r.observacoes);
    }
  }
  return [...porRound.values()]
    .map((r) => ({
      ...r,
      eventos: semDuplicatas(r.eventos, (e) => `${Math.round(e.t_s / 3)}|${e.tipo}`),
      observacoes: semDuplicatas(r.observacoes, (o) => `${Math.round(o.t_s / 3)}|${o.categoria}|${o.avaliacao}`),
    }))
    .sort((a, b) => a.numero - b.numero);
}

const mediana = (nums) => {
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * Descobre como o relógio da API (tempo dentro do round) se alinha ao vídeo,
 * comparando as mortes do jogador vistas pelo Gemini com as da API.
 * Testa as duas bases possíveis: início da fase de compra ou início da ação (barreira caindo).
 */
export function calibrarSincronia(roundsVideo, roundsApi) {
  const video = new Map(roundsVideo.map((r) => [r.numero, r]));
  let melhor = null;
  for (const base of ['acao', 'compra']) {
    const erros = [];
    for (const ra of roundsApi) {
      const rv = video.get(ra.numero);
      const inicio = rv?.[`inicio_${base}_s`];
      if (inicio == null || rv.minha_morte_s == null || !ra.minha_morte) continue;
      erros.push(inicio + ra.minha_morte.t_ms / 1000 - rv.minha_morte_s);
    }
    if (!erros.length) continue;
    const correcao = mediana(erros);
    const residuo = mediana(erros.map((e) => Math.abs(e - correcao)));
    const bruto = mediana(erros.map(Math.abs));
    if (!melhor || bruto < melhor.erro_bruto_s) {
      melhor = { base, correcao_s: Math.round(correcao * 10) / 10, erro_bruto_s: Math.round(bruto * 10) / 10, residuo_s: Math.round(residuo * 10) / 10, amostras: erros.length };
    }
  }
  if (!melhor) return { base: 'acao', correcao_s: 0, amostras: 0, calibrado: false };
  return { ...melhor, calibrado: melhor.amostras >= 2 && melhor.residuo_s <= 5 };
}

/** Coloca os eventos da API (suas kills/mortes, plant, defuse) na linha do tempo do vídeo. */
export function eventosApiNoVideo(roundsVideo, roundsApi, sincronia) {
  const video = new Map(roundsVideo.map((r) => [r.numero, r]));
  const eventos = [];
  for (const ra of roundsApi) {
    const inicio = video.get(ra.numero)?.[`inicio_${sincronia.base}_s`];
    if (inicio == null) continue;
    const noVideo = (ms) => formatarTimestamp(inicio + ms / 1000 - sincronia.correcao_s);
    if (ra.minha_morte) eventos.push({ round: ra.numero, t_video: noVideo(ra.minha_morte.t_ms), tipo: 'morte', descricao: `Você morreu para ${ra.minha_morte.por} (${ra.minha_morte.arma ?? '?'}) em ${ra.minha_morte.onde ?? '?'}` });
    for (const k of ra.meus_abates) eventos.push({ round: ra.numero, t_video: noVideo(k.t_ms), tipo: 'abate', descricao: `Você matou ${k.vitima} (${k.arma ?? '?'}) de ${k.de_onde ?? '?'}` });
    if (ra.plant) eventos.push({ round: ra.numero, t_video: noVideo(ra.plant.t_ms), tipo: 'plant', descricao: `Spike plantada no ${ra.plant.site} por ${ra.plant.por}` });
    if (ra.defuse) eventos.push({ round: ra.numero, t_video: noVideo(ra.defuse.t_ms), tipo: 'defuse', descricao: `Spike desarmada por ${ra.defuse.por}` });
  }
  return eventos;
}

/** Formata os campos *_s de volta para MM:SS para leitura humana. */
export function paraLeitura(rounds) {
  return rounds.map((r) => ({
    numero: r.numero,
    placar_no_hud: r.placar_no_hud,
    inicio_compra: formatarTimestamp(r.inicio_compra_s),
    inicio_acao: formatarTimestamp(r.inicio_acao_s),
    minha_morte: formatarTimestamp(r.minha_morte_s),
    eventos: r.eventos.map(({ t_s, ...e }) => ({ ...e, t: formatarTimestamp(t_s) })),
    observacoes: r.observacoes.map(({ t_s, ...o }) => ({ ...o, t: formatarTimestamp(t_s) })),
  }));
}
