---
name: analisar-partida
description: Analisa uma partida gravada de Valorant (vídeo do OBS + dados da Riot) e escreve o Relatório com erros, acertos, Foco e Treino, atualizando o Perfil do Jogador. Use quando o Keven pedir para analisar uma partida, um vídeo ou "a última partida".
---

# Analisar partida

Argumento opcional: caminho do vídeo. Sem argumento, usa o vídeo mais recente de `PASTA_GRAVACOES`.

## 1. Identificar a partida
Rode `npm run encontrar -- "<video>"` (ou sem argumento). Mostre ao Keven a partida mais provável (data, mapa, agente, placar, KDA) e **peça confirmação** antes de seguir. Se ele indicar outra, use o `match_id` dela.

## 2. Dados da Riot
`npm run dados -- <match_id>` → anote o `PASTA=` impresso.

## 3. Gemini assiste o vídeo
`npm run assistir -- "<video>" "<pasta>"` (rode em background; uma partida de 40 min leva alguns minutos por causa das pausas do plano grátis).
- Se falhar no meio (limite de taxa), rode de novo: as partes prontas são reaproveitadas.
- Se o erro disser que nenhum modelo está liberado, rode `npm run modelos` e ajuste `GEMINI_MODEL` no `.env`.

## 3b. Gemini revisa a mira duelo a duelo
Depois do passo 3: `npm run mira -- "<pasta>"` (em background; ~1 chamada por abate/morte com pausa de 20 s, então espere de 10 a 30 min). Gera `<pasta>/mira-duelos.json`. Se parar no meio, rode de novo: os duelos prontos ficam em `janelas/mira-NN.json`.

## 4. Ler o material
- `<pasta>/dados.json`, `<pasta>/log-video.json` e `<pasta>/mira-duelos.json` (inteiros).
- `perfil.md`, `conhecimento/principios.md`.
- Em `conhecimento/jogo/agentes.md`, só a seção do agente jogado.
- Confira `log-video.json → sincronia`: se `calibrado` for false, use os timestamps das observações do Gemini e trate `eventos_api_no_video` como aproximados.

## 5. Escolher os Achados
Cruze as fontes (regras em `CLAUDE.md`):
- Sinais objetivos em `dados.json`: `first_deaths`, `mortes_isoladas`, mortes não trocadas, morte com utilitário guardado, compra fora do time, `hs_pct`.
- Para cada sinal, procure no `log-video.json` o que aconteceu naquele round (mira, posição, decisão) e o timestamp.
- Observações do Gemini com `gravidade` 3 e as que se repetem em vários rounds.
- Selecione **3 a 5 Erros** (os que mais custaram) e **2 a 4 Acertos**. Agrupe repetições ("em 4 rounds você...") com o timestamp do exemplo mais claro e a lista dos outros.

## 6. Escrever `<pasta>/relatorio.md`
```markdown
# <Mapa> · <Agente> · <Vitória|Derrota> <placar> · <data>

**Resumo:** 2–3 frases sobre como foi a partida e o principal motivo do resultado individual.
**Números:** KDA · ACS · ADR · HS% · first bloods/first deaths · mortes trocadas X/Y · isoladas N

## Mira
**Comentário:** como está a mira nesta partida, apoiado numa tabela que cruza o estado da mira antes do contato (altura, pré-mira) com o resultado do duelo, a partir de `mira-duelos.json`, e confirmado por `eu.acertos` (cabeça/corpo/perna) e `eu.dano` do `dados.json`.
### Pontos positivos
- **[MM:SS] <título>** — o que fez bem (<MIRA/MOV ID>).
### Pontos negativos
1. **<defeito>** — [MM:SS] (também MM:SS...): o que se vê e quantos duelos (<ID>).
### Como melhorar o ponto mais fraco
Um defeito só (o que mais se repete e mais vira morte): a regra, um treino concreto (duração, onde) e o critério de sucesso em número, para comparar na próxima análise.
> Limite: diga o que o Gemini não consegue ver com confiança. A revisão de mira usa 5 quadros por segundo, com pouco detalhe por quadro: "atirou parado" e controle de recuo não são confiáveis. Altura e pré-mira só valem quando as 3 rodadas concordam (`votos`); o que divergiu é "incerto" e não entra na contagem. Descarte duelos com `duelo_visivel: false` ou `confianca: baixa`.

## Erros que mais custaram
### 1. <título curto> — [MM:SS] (também em MM:SS, MM:SS)
- **O que aconteceu:** ...
- **Por que é erro:** <Princípio ID> — ...
- **Como corrigir:** ação concreta para a próxima partida.

## Acertos
- **[MM:SS] <título>** — o que fez bem e por que funciona (<Princípio ID>).

## Comparado ao seu histórico
Recorrências do perfil: melhorou, piorou ou se repetiu.

## Foco para as próximas partidas
Um hábito só, formulado como ação observável ("antes de virar cada quina, a mira já está na altura da cabeça no canto").

## Treino
Exercício concreto, duração e critério de sucesso.
```

## 7. Escrever `<pasta>/rounds.md`
Uma linha por round: número, lado, compra, resultado, o que você fez (abates/morte com timestamp), observação principal.

## 8. Registrar no histórico e atualizar `perfil.md`
O perfil é gerado a partir do `historico.json`: o código conta recorrências, tendências e médias. Não edite à mão as seções Foco atual, Erros recorrentes, Pontos fortes, Médias e Histórico, porque elas são sobrescritas. Nota livre vai em outra seção (ex.: "## Notas do coach").
- Escreva `<pasta>/achados.json` (formato no topo de `scripts/lib/historico.mjs`), com `"analise": "claude"`, o Foco, os Erros do relatório mais o defeito principal da Mira, e os Acertos em `fortes`.
  - `id`: reaproveite o id de `historico.json` (E1, F2...) quando for o mesmo problema de fundo, mesmo com outras palavras; senão use `"novo"`.
  - `detalhe`: o número que permite comparar (ex.: "mira no peito em 9/16 duelos", "6 mortes isoladas, 1 trocada").
- Rode `node scripts/perfil.mjs "<pasta>"`. Reanalisar a mesma partida substitui o registro anterior.

## 9. Responder ao Keven
No chat: resumo de 3 linhas, o ponto mais fraco da mira, os Erros nº 1 e 2 com timestamp, o Foco, e o caminho do `relatorio.md`.
