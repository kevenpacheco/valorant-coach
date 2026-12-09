# Postgres local como fonte da verdade

Com o painel, os dados saem dos arquivos (`historico.json`, `perfil.md`) e vão para um **Postgres local, rodando no Docker**, que passa a ser a única fonte da verdade. A escolha foi pelo relacional porque o que o painel mostra cruza tabelas: Erros recorrentes, Médias, tendência por categoria de Princípio e Evolução são agregações de Partida → Achado → Princípio, e as chaves estrangeiras garantem que um Achado nunca cite um Princípio inexistente (coisa que hoje o código confere na mão). Os dados brutos, que têm cara de documento (resposta da HenrikDev, Log do Vídeo, revisão de Mira), ficam inteiros em colunas `jsonb`. O esquema já nasce com um usuário por linha, pronto para vários jogadores.

## Considered Options

- **Arquivos continuam como fonte da verdade**: o terminal e o painel veriam a mesma coisa sem sincronizar nada, mas as agregações ficariam no código e a separação por usuário seria em pastas.
- **Não relacional (Mongo/Firestore)**: só serviria bem com "um documento por Partida", e as telas mais importantes (Perfil, Evolução) são justamente entre Partidas.
- **Supabase**: traria Auth e hospedagem prontos, mas depende de internet, pausa no plano grátis e prende o projeto a um serviço externo. Preferimos tudo local, com autenticação própria.
- **SQLite agora, Postgres depois**: mais simples hoje, mas exigiria migrar banco e dialeto ao hospedar.

## Consequences

- O `/analisar-partida` (Claude) continua escrevendo `achados.json` e `relatorio.md`, e no passo 8 passa a **importar para o banco**. O `analisar` (Gemini) grava direto no banco. O `perfil.md` passa a ser **gerado a partir do banco**, porque a skill do Claude o lê antes de cada análise.
- `partidas/<pasta>/` vira pasta de trabalho local (vídeo, janelas, arquivos intermediários). O que vale é o banco.
- Os Princípios continuam em `conhecimento/principios.md`, versionados no git, e um script os sincroniza com a tabela do banco, para as chaves estrangeiras e para a página Base de Conhecimento.
- O histórico atual (`historico.json`) **não** é importado: o Perfil no banco começa do zero.
- Cadastro, login e sessão são implementados pelo próprio projeto, sem serviço externo.
