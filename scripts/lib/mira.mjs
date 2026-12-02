// Votação entre rodadas do Gemini sobre o mesmo duelo.
// Motivo (teste de 2026-11-28): numa rodada única, a altura da mira inverteu entre cabeça e peito
// em 2 de 4 duelos. Só conta o que se repete em todas as rodadas.

/** Campos categóricos que entram na votação. */
export const CAMPOS_VOTADOS = ['duelo_visivel', 'altura_mira_antes', 'pre_mira', 'correcao_vertical', 'abertura', 'disparo', 'agachou', 'quem_atirou_primeiro'];
const CAMPOS_TEXTO = ['descricao', 'ponto_forte', 'ponto_fraco', 'errou_tiros'];
const ORDEM_CONFIANCA = ['baixa', 'media', 'alta'];

/**
 * Junta N rodadas do mesmo duelo. Campo unânime fica com o valor; divergente vira "incerto".
 * `parado_ao_atirar` fica de fora: o Gemini responde "sim" quase sempre (errou o gabarito de 02:24).
 */
export function consolidarRodadas(rodadas) {
  if (!rodadas.length) throw new Error('consolidarRodadas: nenhuma rodada');
  const [base] = rodadas;
  const saida = {
    duelo: base.duelo, round: base.round, tipo: base.tipo, t_video: base.t_video, arma: base.arma,
    distancia_m: base.distancia_m, oponente: base.oponente, rodadas: rodadas.length,
    modelos: rodadas.map((r) => r.modelo),
  };
  const votos = {};
  const divergentes = [];
  for (const c of CAMPOS_VOTADOS) {
    const vs = rodadas.map((r) => r[c]);
    votos[c] = vs;
    const unanime = vs.every((v) => v === vs[0]);
    saida[c] = unanime ? vs[0] : 'incerto';
    if (!unanime) divergentes.push(c);
  }
  saida.confianca = rodadas.map((r) => r.confianca).reduce((a, b) => (ORDEM_CONFIANCA.indexOf(b) < ORDEM_CONFIANCA.indexOf(a) ? b : a));
  saida.campos_incertos = divergentes;
  for (const c of CAMPOS_TEXTO) saida[c] = rodadas.map((r) => r[c] ?? '').filter(Boolean);
  saida.votos = votos;
  return saida;
}
