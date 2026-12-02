// Baixa dados estáticos do jogo (valorant-api.com, gratuito) para conhecimento/jogo/.
// Uso: npm run jogo
import { writeFileSync } from 'node:fs';
import { caminho, garantirPasta } from './lib/config.mjs';

const API = 'https://valorant-api.com/v1';

async function baixar(rota, idioma = 'pt-BR') {
  const r = await fetch(`${API}/${rota}${rota.includes('?') ? '&' : '?'}language=${idioma}`);
  if (!r.ok) throw new Error(`valorant-api.com ${r.status} em ${rota}`);
  return (await r.json()).data;
}

const limpar = (t) => String(t ?? '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const SLOTS = { Ability1: 'Q', Ability2: 'E', Grenade: 'C', Ultimate: 'X', Passive: 'Passiva' };

function agentesMd(agentes) {
  const porFuncao = {};
  for (const a of agentes) (porFuncao[a.role?.displayName ?? 'Sem função'] ??= []).push(a);
  let md = '# Agentes\n\nGerado de valorant-api.com (pt-BR). Teclas: C, Q, E, X (ultimate).\n';
  for (const [funcao, lista] of Object.entries(porFuncao).sort()) {
    md += `\n## ${funcao}\n`;
    for (const a of lista.sort((x, y) => x.displayName.localeCompare(y.displayName))) {
      md += `\n### ${a.displayName}\n${limpar(a.description)}\n\n`;
      const habilidades = [...a.abilities].sort((x, y) => 'GrenadeAbility1Ability2UltimatePassive'.indexOf(x.slot) - 'GrenadeAbility1Ability2UltimatePassive'.indexOf(y.slot));
      for (const h of habilidades) md += `- **${SLOTS[h.slot] ?? h.slot} — ${h.displayName}**: ${limpar(h.description)}\n`;
    }
  }
  return md;
}

function armasMd(armas) {
  let md = '# Armas\n\nGerado de valorant-api.com. Dano por faixa de distância: cabeça / corpo / perna.\n\n';
  md += '| Arma | Categoria | Preço | Cadência (tiros/s) | Pente | Dano (faixa: cab/corpo/perna) |\n|---|---|---|---|---|---|\n';
  const ordenadas = [...armas].sort((a, b) => (a.shopData?.cost ?? 0) - (b.shopData?.cost ?? 0));
  for (const w of ordenadas) {
    const s = w.weaponStats;
    const faixas = (s?.damageRanges ?? [])
      .map((d) => `${d.rangeStartMeters}-${d.rangeEndMeters}m: ${Math.round(d.headDamage)}/${Math.round(d.bodyDamage)}/${Math.round(d.legDamage)}`)
      .join('; ');
    md += `| ${w.displayName} | ${w.shopData?.categoryText ?? w.category?.split('::')[1] ?? ''} | ${w.shopData?.cost ?? '—'} | ${s?.fireRate ?? '—'} | ${s?.magazineSize ?? '—'} | ${faixas || '—'} |\n`;
  }
  return md;
}

async function main() {
  const pasta = garantirPasta(caminho('conhecimento', 'jogo'));
  console.log('Baixando agentes, armas e mapas de valorant-api.com...');
  const [agentes, armas, mapasPt, mapasEn] = await Promise.all([
    baixar('agents?isPlayableCharacter=true'),
    baixar('weapons'),
    baixar('maps'),
    baixar('maps', 'en-US'),
  ]);

  writeFileSync(`${pasta}/agentes.md`, agentesMd(agentes));
  writeFileSync(`${pasta}/armas.md`, armasMd(armas));

  // Mapas jogáveis = os que têm callouts. Callouts em pt-BR, indexados por uuid e por nome (en/pt).
  const callouts = { mapas: {}, chaves: {} };
  let mapasMd = '# Mapas e callouts\n\nGerado de valorant-api.com (pt-BR). Regiões agrupadas por área.\n';
  for (const m of mapasPt.filter((m) => m.callouts?.length).sort((a, b) => a.displayName.localeCompare(b.displayName))) {
    const en = mapasEn.find((x) => x.uuid === m.uuid);
    const lista = m.callouts.map((c) => ({
      nome: `${c.superRegionName} ${c.regionName}`.trim(),
      area: c.superRegionName,
      x: c.location.x,
      y: c.location.y,
    }));
    callouts.mapas[m.uuid] = { nome: m.displayName, nome_en: en?.displayName ?? m.displayName, callouts: lista };
    for (const chave of [m.uuid, m.displayName.toLowerCase(), en?.displayName?.toLowerCase()].filter(Boolean)) callouts.chaves[chave] = m.uuid;

    const porArea = {};
    for (const c of lista) (porArea[c.area] ??= []).push(c.nome.slice(c.area.length).trim());
    mapasMd += `\n## ${m.displayName}${m.tacticalDescription ? ` (${m.tacticalDescription})` : ''}\n`;
    for (const [area, nomes] of Object.entries(porArea)) mapasMd += `- **${area}**: ${nomes.join(', ')}\n`;
  }
  writeFileSync(`${pasta}/mapas.md`, mapasMd);
  writeFileSync(`${pasta}/callouts.json`, JSON.stringify(callouts));

  console.log(`✔ ${agentes.length} agentes, ${armas.length} armas, ${Object.keys(callouts.mapas).length} mapas → conhecimento/jogo/`);
}

main().catch((e) => {
  console.error(`✖ ${e.message}`);
  process.exit(1);
});
