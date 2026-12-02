# Coach de Valorant

Coach com IA que assiste suas partidas gravadas e aponta **erros, acertos e o que treinar**: mira, movimentação, posicionamento, tomada de decisão, utilitário, economia e comunicação. Ele lembra dos erros que se repetem entre partidas e cobra evolução.

Feito para rodar dentro do **Claude Code**: sem servidor, sem app.

## Como funciona

```
Gravação (OBS) ──► Gemini assiste o vídeo ──► Log do Vídeo (o que viu, com timestamps)
                                                         │
API da Riot (HenrikDev) ──► dados da partida ────────────┤
                                                         ▼
           Base de Conhecimento + Perfil do Jogador ──► Claude analisa ──► Relatório
```

1. **Gemini** (plano grátis) assiste a gravação inteira, em partes de 15 min, e registra por round o que viu e ouviu.
2. **API da Riot** traz os fatos: kills, mortes, posições, economia. O coach calcula sinais objetivos: mortes isoladas, mortes não trocadas, first deaths, compra fora do time.
3. **Claude** cruza as duas fontes com os Princípios da Base de Conhecimento e com o seu histórico e escreve o Relatório.

Por que essa divisão: [`docs/adr/0001-gemini-ve-claude-analisa.md`](docs/adr/0001-gemini-ve-claude-analisa.md). Vocabulário: [`GLOSSARY.md`](GLOSSARY.md).

## Começando

Passo a passo completo (chaves, `.env`, OBS) em **[`docs/setup.md`](docs/setup.md)**. Resumo:

```
npm install
npm run jogo          # baixa agentes, habilidades, armas e mapas
copy .env.example .env  # e preencha as chaves e seu Riot ID
```

Requisitos: Node 21.7+, OBS Studio, chave do Google AI Studio (grátis) e chave Standard da HenrikDev (grátis).

## Uso

No Claude Code, dentro desta pasta:

| Comando | O que faz |
|---|---|
| `/analisar-partida` | Analisa a gravação mais recente (ou `/analisar-partida "C:\caminho\video.mp4"`) |
| `/adicionar-aula <link do YouTube>` | O coach aprende os conceitos de uma aula e atualiza os Princípios |

Scripts avulsos:

| Script | O que faz |
|---|---|
| `npm run jogo` | Atualiza dados do jogo (rode quando sair agente/mapa novo) |
| `npm run modelos` | Lista os modelos Gemini liberados para sua chave |
| `npm run encontrar -- [video]` | Descobre qual partida da Riot corresponde à gravação |
| `npm run dados -- <match_id>` | Baixa e resume a partida → `partidas/<pasta>/dados.json` |
| `npm run assistir -- <video> <pasta>` | Gemini assiste o vídeo → `partidas/<pasta>/log-video.json` |
| `npm run aula -- <url>` | Gemini assiste uma aula → `conhecimento/aulas/` |
| `npm run teste` | Testes da lógica interna |

## O que sai de cada análise

`partidas/<data>-<mapa>/`
- `relatorio.md`: resumo, números, **3 a 5 erros mais caros** e acertos (cada um com o minuto do vídeo e o Princípio relacionado), comparação com o histórico, **um Foco** e **um Treino**.
- `rounds.md`: detalhe round a round.
- `dados.json` (fatos da Riot) e `log-video.json` (observações do Gemini).

E o [`perfil.md`](perfil.md) é atualizado com erros recorrentes, pontos fortes, médias e histórico.

## Estrutura

```
├── CLAUDE.md                  # instruções do coach (persona e regras de análise)
├── perfil.md                  # Perfil do Jogador
├── conhecimento/
│   ├── principios.md          # Princípios com id (MIRA-01, POS-03...) + checklists Omen/Sova/Cypher
│   ├── aulas/                 # notas de cada aula processada
│   └── jogo/                  # agentes, armas, mapas/callouts (gerado)
├── partidas/                  # uma pasta por partida analisada
├── scripts/                   # Node.js (Gemini, HenrikDev, valorant-api.com)
├── .claude/skills/            # /analisar-partida e /adicionar-aula
└── docs/                      # setup e decisões (ADR)
```

## Versões

A cada push na `main`, o GitHub Actions ([`versao.yml`](.github/workflows/versao.yml), com a [conventional-changelog-action](https://github.com/TriPSs/conventional-changelog-action)) gera **uma** versão: atualiza o `package.json` e o `CHANGELOG.md`, faz o commit `chore(release): vX.Y.Z` e cria a tag. A base é a `v0.0.0`, no commit inicial.

A mensagem dos commits ([Conventional Commits](https://www.conventionalcommits.org/pt-br/)) decide o quanto sobe. Num push com vários commits, vale o maior incremento:

| Commit | Sobe | Exemplo |
|---|---|---|
| `feat!:` ou rodapé `BREAKING CHANGE:` | major | `v0.3.2` → `v1.0.0` |
| `feat:` | minor | `v0.3.2` → `v0.4.0` |
| qualquer outro (`fix:`, `chore:`, `docs:`...) | patch | `v0.3.2` → `v0.3.3` |

Como a versão cria um commit no GitHub, rode `git pull` antes do próximo push. Dá para disparar o workflow à mão na aba **Actions**.

## Custos

- **Plano grátis do Gemini:** R$ 0. Uma partida de ~40 min em resolução baixa usa ~240 mil tokens, e o script divide em partes e pausa entre elas para caber nos limites.
- **Se migrar para o pago:** estimativa de R$ 1 a R$ 3 por partida com um modelo Flash (confira a [tabela oficial](https://ai.google.dev/gemini-api/docs/pricing)).
- **HenrikDev, valorant-api.com e a análise no Claude Code:** sem custo extra.

## Status e limitações (v1)

- ✅ Dados do jogo e lógica interna testados.
- ⏳ Gemini e HenrikDev ainda não validados com uma partida real.
- A **sincronia vídeo ↔ API** é calibrada automaticamente pelas suas mortes. Na primeira partida, confira 3 timestamps do relatório no vídeo.
- O Gemini assiste a **1 quadro por segundo**: vê bem posicionamento da mira, posição e decisões, mas **não** flick, spray ou microajuste.
- Os Princípios iniciais são uma *semente* escrita pelo Claude e devem ser confirmados ou substituídos pelas aulas.

## Próximos passos (v1.1+)

- Reanalisar só os duelos com mais quadros por segundo (flick/spray), usando os horários das kills da API.
- Aceitar link do YouTube como entrada.
- Gráficos de evolução no perfil.
- Lineups do Sova por mapa.
