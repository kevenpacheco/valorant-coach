import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { env, caminho, garantirPasta, dormir } from './config.mjs';

const BASE = 'https://api.henrikdev.xyz';

async function henrik(rota, params = {}) {
  const url = new URL(BASE + rota);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  for (let tentativa = 0; tentativa < 4; tentativa++) {
    const r = await fetch(url, { headers: { Authorization: env('HENRIK_API_KEY'), Accept: 'application/json' } });
    if (r.status === 429) {
      let reset = Number(r.headers.get('x-ratelimit-reset')) || 30;
      if (reset > 1e9) reset = Math.max(1, reset - Date.now() / 1000); // veio como epoch
      console.warn(`  · limite da HenrikDev, aguardando ${Math.ceil(reset)}s...`);
      await dormir((Math.ceil(reset) + 1) * 1000);
      continue;
    }
    const corpo = await r.json().catch(() => null);
    if (!r.ok) {
      const detalhe = corpo?.errors?.map((e) => e.message).join('; ') || r.statusText;
      throw new Error(`HenrikDev ${r.status} em ${rota}: ${detalhe}`);
    }
    return corpo.data;
  }
  throw new Error('HenrikDev: limite de requisições excedido várias vezes.');
}

const pastaCache = () => garantirPasta(caminho('partidas', '.cache'));
const arquivoCache = (id) => caminho('partidas', '.cache', `${id}.json`);

function salvarCache(partida) {
  pastaCache();
  writeFileSync(arquivoCache(partida.metadata.match_id), JSON.stringify(partida));
}

/** Últimas partidas do jogador do .env (cada uma já vem completa e fica em cache). */
export async function listarPartidas(quantidade = 10) {
  const regiao = env('REGION', 'br');
  const plataforma = env('PLATFORM', 'pc');
  const nome = encodeURIComponent(env('RIOT_NAME'));
  const tag = encodeURIComponent(env('RIOT_TAG'));
  const partidas = await henrik(`/valorant/v4/matches/${regiao}/${plataforma}/${nome}/${tag}`, { size: quantidade });
  for (const p of partidas ?? []) salvarCache(p);
  return partidas ?? [];
}

export async function buscarPartida(id) {
  if (existsSync(arquivoCache(id))) return JSON.parse(readFileSync(arquivoCache(id), 'utf8'));
  const partida = await henrik(`/valorant/v4/match/${env('REGION', 'br')}/${id}`);
  salvarCache(partida);
  return partida;
}

/** Encontra o jogador do .env dentro de uma partida. */
export function acharEu(partida) {
  const nome = env('RIOT_NAME').toLowerCase();
  const tag = env('RIOT_TAG').toLowerCase();
  const eu = partida.players.find((p) => p.name?.toLowerCase() === nome && p.tag?.toLowerCase() === tag);
  if (!eu) throw new Error(`Não achei ${env('RIOT_NAME')}#${env('RIOT_TAG')} nesta partida.`);
  return eu;
}
