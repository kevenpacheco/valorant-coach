// Baixa a partida da Riot (HenrikDev) e grava um resumo enxuto em partidas/<pasta>/dados.json.
// Uso: npm run dados -- <match_id>
import { writeFileSync } from 'node:fs';
import { caminho, garantirPasta, fail } from './lib/config.mjs';
import { buscarPartida, acharEu } from './lib/henrik.mjs';
import { calloutsDoMapa } from './lib/callouts.mjs';
import { resumirPartida, nomePasta } from './lib/resumo.mjs';

const id = process.argv[2];
if (!id) fail('Uso: npm run dados -- <match_id>');

const partida = await buscarPartida(id);
const eu = acharEu(partida);
const callouts = calloutsDoMapa(partida.metadata.map);
if (!callouts.length) console.warn(`⚠ Sem callouts para o mapa ${partida.metadata.map?.name}; rode \`npm run jogo\` para atualizar.`);

const resumo = resumirPartida(partida, eu, callouts);
const pasta = garantirPasta(caminho('partidas', nomePasta(partida)));
writeFileSync(`${pasta}/dados.json`, JSON.stringify(resumo, null, 1));

const e = resumo.eu;
console.log(`✔ ${resumo.partida.mapa} · ${resumo.partida.resultado} ${resumo.partida.placar} · ${e.agente} · KDA ${e.kda} · ACS ${e.acs} · ADR ${e.adr} · HS ${e.hs_pct}%`);
console.log(`  first bloods ${e.first_bloods} · first deaths ${e.first_deaths} · mortes trocadas ${e.mortes_trocadas}/${e.mortes} · isoladas ${e.mortes_isoladas} · trocas feitas ${e.trocas_feitas}`);
console.log(`PASTA=${pasta}`);
