# Gemini assiste o vídeo, Claude analisa

A gravação da partida inteira é a fonte principal, mas o Claude só lê imagens, não vídeo. Decidimos dividir o trabalho: o **Gemini** (que lê vídeo e áudio nativamente, inclusive no plano grátis) assiste a gravação e produz um **Log do Vídeo** factual com timestamps, e o **Claude**, dentro do Claude Code, cruza esse log com os dados da Riot (HenrikDev API), a Base de Conhecimento e o Perfil do Jogador para escrever o Relatório. Assim o julgamento ("isso foi erro?") fica num só lugar, auditável e editável, e o Gemini fica restrito a observar.

## Considered Options

- **Só Claude, extraindo frames com ffmpeg**: sem conta extra, mas pesado, lento e cego para movimento (mira).
- **Recortes guiados pela API**: eficiente, mas perde tudo que acontece fora dos duelos. Fica para a v1.1 como complemento (fps alto nos duelos).

## Consequences

- O Log do Vídeo pode conter erros de percepção do Gemini; o Claude deve tratá-lo como evidência a confirmar com os dados da API, não como verdade.
- Trocar de provedor de vídeo afeta só `scripts/assistir.mjs` e `scripts/aula.mjs`.
