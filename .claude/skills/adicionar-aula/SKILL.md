---
name: adicionar-aula
description: Transforma uma aula de Valorant do YouTube em Princípios da Base de Conhecimento (conhecimento/principios.md), citando a fonte. Use quando o Keven mandar link de aula, vídeo de professor ou canal para o coach aprender.
---

# Adicionar aula

Argumento: uma ou mais URLs públicas do YouTube.

1. Para cada URL, rode `npm run aula -- "<url>"`. Se der limite de taxa, espere e repita; processe uma por vez.
2. Leia a nota gerada em `conhecimento/aulas/`.
3. Integre em `conhecimento/principios.md`:
   - Conceito novo → novo Princípio na categoria certa, com o próximo id livre (ex.: POS-07), no formato dos existentes, com a fonte `[canal – título @ MM:SS](link com &t=)`.
   - Conceito que já existe → acrescente a fonte e refine o texto/"como aparece na gravação" se a aula for mais precisa. **Não mude ids existentes** (relatórios antigos citam eles).
   - Princípio da semente que a aula contradiz → mostre ao Keven e pergunte qual vale.
   - Dica específica de agente → checklist do papel/agente.
   - Ignore o que for genérico demais ("treine mais") ou fora do jogo competitivo.
4. Responda com: quantos Princípios novos, quais foram refinados e qualquer conflito.

Se o Keven passar um **canal** em vez de um vídeo, pesquise as aulas de fundamentos desse canal mais úteis para Platina e para Omen/Sova/Cypher, proponha uma lista de 3 a 5 vídeos e espere ele aprovar antes de processar.
