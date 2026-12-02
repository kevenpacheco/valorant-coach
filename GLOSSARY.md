# Coach de Valorant

Um coach que acompanha as partidas de um jogador de Valorant e o ajuda a melhorar mira, posicionamento, decisão e uso de utilitário, com base em conceitos de professores.

## Jogo

**Partida**:
Um jogo completo de Valorant, do primeiro ao último **Round**, identificado pelo id da Riot.
_Avoid_: jogo, match, game

**Round**:
Uma rodada dentro da **Partida**, da fase de compra até a vitória de um dos times.
_Avoid_: rodada, turno

**Duelo**:
Uma troca de tiros entre o jogador e um adversário, que termina em kill, morte ou recuo.
_Avoid_: confronto, engagement, fight

**Troca**:
Quando um aliado mata o adversário que acabou de matar um companheiro, poucos segundos depois.
_Avoid_: trade, refrag

## Análise

**Log do Vídeo**:
O registro, round a round e com timestamps, do que o Gemini viu e ouviu na gravação de uma **Partida**. É observação, não veredito.
_Avoid_: transcrição, análise do vídeo

**Achado**:
Um **Erro** ou **Acerto** concreto numa **Partida**, sempre com timestamp, evidência e o **Princípio** relacionado.
_Avoid_: feedback, dica, insight

**Erro**:
Um **Achado** em que o jogador violou um **Princípio** e isso custou (ou poderia ter custado) o **Round**.
_Avoid_: falha, mistake

**Acerto**:
Um **Achado** em que o jogador aplicou bem um **Princípio**.
_Avoid_: ponto positivo, highlight

**Relatório**:
O documento que o coach entrega por **Partida**: os **Achados** mais importantes, um **Foco** e um **Treino**.
_Avoid_: review, análise

**Foco**:
O único hábito que o jogador deve priorizar nas próximas partidas, escolhido a partir dos **Erros** recorrentes.
_Avoid_: meta, objetivo

**Treino**:
Um exercício concreto, fora da partida (Range, Aim Lab, deathmatch), que ataca o **Foco**.
_Avoid_: drill, rotina

## Conhecimento

**Base de Conhecimento**:
O conjunto de **Princípios** e dados do jogo que o coach usa para julgar uma **Partida**.
_Avoid_: treinamento, dataset

**Princípio**:
Uma regra de bom jogo, com id estável (ex.: MIRA-01), vinda de uma **Aula** ou da semente inicial.
_Avoid_: conceito, regra, dica

**Aula**:
Um vídeo de professor no YouTube, destilado em **Princípios** com a fonte citada.
_Avoid_: tutorial, vídeo de treino

**Perfil do Jogador**:
O histórico persistente do jogador: rank, agentes, **Erros** recorrentes, **Foco** atual e evolução.
_Avoid_: memória, histórico
