# Coach de Valorant

Um coach que acompanha as partidas de um jogador de Valorant e o ajuda a melhorar mira, posicionamento, decisão e uso de utilitário, com base em conceitos de professores.

No código, banco e API, cada termo usa o nome em inglês indicado em _Code_. O _Avoid_ vale para o texto em português.

## Conta

**Usuário**:
Quem entra no painel com login e senha.
_Code_: `User`
_Avoid_: conta, cliente

**Conta Riot**:
A identidade do jogador no Valorant, identificada pelo Riot ID (nome#tag), de onde vêm o **Rank** e as **Partidas**.
_Code_: `RiotAccount`
_Avoid_: conta, nick, perfil

**Rank**:
O nível competitivo da **Conta Riot** (ex.: Platina 1).
_Code_: `Rank`
_Avoid_: elo, patente

## Jogo

**Partida**:
Um jogo completo de Valorant, do primeiro ao último **Round**, identificado pelo id da Riot.
_Code_: `Match`
_Avoid_: jogo, game

**Round**:
Uma rodada dentro da **Partida**, da fase de compra até a vitória de um dos times.
_Code_: `Round`
_Avoid_: rodada, turno

**Duelo**:
Uma troca de tiros entre o jogador e um adversário, que termina em kill, morte ou recuo.
_Code_: `Duel`
_Avoid_: confronto, engagement, fight

**Troca**:
Quando um aliado mata o adversário que acabou de matar um companheiro, poucos segundos depois.
_Code_: `Trade`
_Avoid_: refrag

## Análise

**Log do Vídeo**:
O registro, round a round e com timestamps, do que o Gemini viu e ouviu na gravação de uma **Partida**. É observação, não veredito.
_Code_: `VideoLog`
_Avoid_: transcrição, análise do vídeo

**Achado**:
Um **Erro** ou **Acerto** concreto numa **Partida**, sempre com timestamp, evidência e o **Princípio** relacionado.
_Code_: `Finding`
_Avoid_: feedback, dica, insight

**Erro**:
Um **Achado** em que o jogador violou um **Princípio** e isso custou (ou poderia ter custado) o **Round**.
_Code_: `Mistake`
_Avoid_: falha

**Acerto**:
Um **Achado** em que o jogador aplicou bem um **Princípio**.
_Code_: `Strength`
_Avoid_: ponto positivo, highlight

**Análise**:
O processo que transforma a gravação de uma **Partida** em **Relatório**, passando por etapas e com um status (na fila, rodando, falhou, pronta).
_Code_: `Analysis`
_Avoid_: usar "análise" como sinônimo de **Relatório**

**Relatório**:
O documento que o coach entrega por **Partida**: os **Achados** mais importantes, um **Foco** e um **Treino**. Uma **Partida** pode ter mais de um, cada um com seu autor (Claude ou Gemini).
_Code_: `Report`
_Avoid_: review, análise

**Foco**:
O único hábito que o jogador deve priorizar nas próximas partidas, escolhido a partir dos **Erros** recorrentes.
_Code_: `Focus`
_Avoid_: meta, objetivo

**Treino**:
Um exercício concreto, fora da partida (Range, Aim Lab, deathmatch), que ataca o **Foco**.
_Code_: `Drill`
_Avoid_: rotina

## Conhecimento

**Base de Conhecimento**:
O conjunto de **Princípios** e dados do jogo que o coach usa para julgar uma **Partida**.
_Code_: `KnowledgeBase`
_Avoid_: treinamento, dataset

**Princípio**:
Uma regra de bom jogo, com id estável (ex.: MIRA-01), vinda de uma **Aula** ou da semente inicial.
_Code_: `Principle`
_Avoid_: conceito, regra, dica

**Aula**:
Um vídeo de professor no YouTube, destilado em **Princípios** com a fonte citada.
_Code_: `Lesson`
_Avoid_: tutorial, vídeo de treino

**Perfil do Jogador**:
O histórico persistente do jogador: **Rank**, agentes, **Erros** recorrentes, **Foco** atual e evolução.
_Code_: `PlayerProfile`
_Avoid_: memória, histórico
