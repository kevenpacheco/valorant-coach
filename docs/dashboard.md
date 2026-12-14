# Painel (dashboard)

Roteiro do painel web para usar o coach por uma interface. Vocabulário: `GLOSSARY.md` (o código usa os nomes em inglês do `_Code_`). Por que Postgres local: `docs/adr/0002-postgres-local-como-fonte-da-verdade.md`.

## Arquitetura

- **Local primeiro**, já pensado para ser hospedado depois. O esquema do banco nasce com `user_id` em tudo, pronto para vários **Usuários**.
- **Postgres local no Docker** é a única fonte da verdade. Os dados brutos (resposta da HenrikDev, **Log do Vídeo**, revisão de Mira) ficam em colunas `jsonb`.
- O `historico.json` **não** é importado: o **Perfil do Jogador** no banco começa do zero. O arquivo só sai depois que a primeira **Análise** pelo painel funcionar de ponta a ponta (ele continua no histórico do git).
- Os **Princípios** continuam em `conhecimento/principios.md` (git). Um script os sincroniza com a tabela `principles`, para as chaves estrangeiras e a página Base de Conhecimento.
- O `/analisar-partida` (Claude) continua escrevendo `achados.json` e `relatorio.md` e, no passo 8, passa a importar para o banco. O `analisar` (Gemini) grava direto no banco. O `perfil.md` passa a ser gerado a partir do banco, porque a skill do Claude o lê antes de cada análise.
- `partidas/<pasta>/` vira pasta de trabalho local (vídeo, janelas, arquivos intermediários).

## Stack e organização

```
web/                 Next.js (App Router): telas em React + API em Route Handlers + Drizzle ORM + executor de Análises (TypeScript)
  src/app/(web)/     as telas: cada page.tsx é uma rota, com seus componentes na mesma pasta
  src/app/api/       os Route Handlers de /api/...
  src/server/        só servidor: banco, sessões, handlers, serviços
docker-compose.yml   só o Postgres, com volume persistente
```

- Front e API são **um projeto só** (Next.js, `web/`; ver `docs/adr/0003-painel-em-nextjs-unico.md`). `npm run dashboard` roda o Next fora do Docker, em http://127.0.0.1:3000: ele precisa enxergar a pasta de gravações e o ffmpeg do Windows.
- O acesso é decidido no servidor, antes de a página renderizar, pelo `src/proxy.ts` (sem sessão, cadastro ou login; logado em /login, início). A barra lateral só aparece para quem está logado (`components/Shell.tsx`). As rotas `/api/...` são Route Handlers que chamam funções em `src/server/handlers/` (testáveis sem subir o Next).
- O servidor importa o `scripts/lib/` existente (JS) sem reescrever.
- Testes do código novo em Vitest. O `npm run teste` atual continua.
- **Idioma:** código, banco e API em inglês (tabelas em snake_case, no plural: `matches`, `findings`, `riot_accounts`). Interface em pt-BR, com os textos num arquivo de tradução desde o início. Os scripts antigos continuam em português (renomeá-los é uma tarefa separada). Documentação e commits continuam em português.

## Conta e configurações

- Login por e-mail e senha: hash argon2id, sessão em cookie httpOnly com a tabela `sessions`.
- **O primeiro cadastro vira o dono e o cadastro fecha.** O convite fica para a fase 2 (junto com upload de vídeo e hospedagem). Na fase 1, a senha é redefinida por um comando no terminal.
- 1 **Usuário** = 1 **Conta Riot** (smurf vira outro Usuário).
- As chaves do Gemini e da HenrikDev ficam por Usuário no banco, criptografadas (AES-GCM) com uma chave mestra no `.env`. O Riot ID fica em `riot_accounts`. O `.env` guarda só a infraestrutura (`DATABASE_URL`, a chave mestra, `PASTA_GRAVACOES`), e os scripts do terminal continuam lendo o `.env` como alternativa.
- O **Rank** vem do endpoint de MMR da HenrikDev (hoje nenhum script o busca), guardado com a data da consulta.

## Análise

1. O painel lista as gravações de `PASTA_GRAVACOES` que ainda não viraram **Partida**.
2. Você escolhe uma, o `encontrar` acha a Partida da Riot correspondente e você confirma (ou escolhe outra entre as competitivas recentes).
3. As etapas rodam com os scripts atuais: `match_data` → `video_log` → `aim_review` → `report`.

- As tabelas `analyses` (status) e `analysis_steps` (início, fim e erro de cada etapa).
- **Uma Análise por vez** (fila), por causa da cota grátis do Gemini.
- O front acompanha consultando a API a cada poucos segundos.
- Se a API cair, a Análise fica como "interrompida", e o botão **Retomar** continua da última etapa concluída.
- As chaves do Usuário vão para os scripts como variáveis de ambiente do processo filho.
- No painel, quem escreve o **Relatório** é o Gemini (`analisar`). Os Relatórios do Claude feitos pelo terminal aparecem marcados como "claude".
- **Relatório principal:** o do Claude quando ele existe. Só o principal alimenta o Perfil, e o outro aparece numa aba.
- O catálogo de **Erros** e **Acertos** (E1, F1...) é de cada Usuário. Médias, "apareceu em X de Y partidas", tendência e **Foco** atual são calculados por consulta (views), nunca guardados.

## Páginas

| Página | Conteúdo |
|---|---|
| Cadastro | Só o primeiro Usuário (o dono). |
| Login | E-mail e senha. |
| Início | **Foco** em destaque com o **Treino** logo abaixo. Erro mais recorrente. Conta Riot (nome#tag, Rank e RR). Últimas 5 Partidas analisadas (vitórias e derrotas, KDA, ACS, HS%, mortes isoladas, com tendência). Última Partida, com link para o Relatório. Análise em andamento, se houver. |
| Análises | Lista de **Partidas** (mapa, agente, placar, KDA), a última em destaque, e o botão "Nova análise". |
| Partida (detalhe) | Relatórios em abas (Claude/Gemini), Rounds, seção Mira, **Achados** com timestamp clicável que abre o vídeo local naquele momento, e o progresso da Análise enquanto ela roda. |
| Perfil | Organizado pelas 7 categorias de Princípio (Mira, Movimentação, Posicionamento, Decisão, Utilitário, Economia, Comunicação): Erros recorrentes, Pontos fortes e tendência. Inclui a **Evolução** (gráficos de ACS, HS%, mortes isoladas e trocadas por Partida, e a linha do tempo dos Focos). |
| Base de Conhecimento | Só leitura: Princípios por categoria, checklists por agente e as **Aulas** de origem. |
| Configurações | Riot ID, chaves de API e o **Diagnóstico** (testa as chaves do Gemini e da HenrikDev, a pasta de gravações e a idade dos dados do jogo). |

Fora por enquanto: controle do OBS pelo painel e Treino como página própria.

## Visual

Regras completas (tokens, componentes, padrões e acessibilidade): `docs/design-system.md`.

- Tema escuro com a paleta do Valorant (vermelho ~`#FF4655`, azul-petróleo escuro ~`#0F1923`, off-white) e detalhes angulares (cantos chanfrados, linhas finas).
- A arte (agentes, mapas, armas, Rank) vem do valorant-api.com, toda num **único módulo de recursos**, para trocar ou remover num ponto só.
- **Fontes gratuitas parecidas:** Oswald ou Bebas Neue nos títulos, Barlow no texto. A Tungsten (Hoefler & Co) e a DIN Next são comerciais, e a Riot não pode ceder o uso.
- Nome e logo próprios, sem o logo do Valorant. No rodapé, o aviso exigido pela política "Legal Jibber Jabber": _"[Nome] was created under Riot Games' 'Legal Jibber Jabber' policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project."_
- A arte da Riot só está liberada enquanto o projeto for gratuito. Se a versão hospedada for paga, vai ser preciso registrar o produto no programa de desenvolvedores da Riot (também necessário para trocar a HenrikDev por uma chave oficial) ou tirar a arte. Decisão adiada para a fase 2.

## Ordem de entrega

1. Banco (Docker + Drizzle) + autenticação (cadastro do dono, login) + Configurações (Riot ID, chaves, Diagnóstico).
2. Nova análise de ponta a ponta + página Partida (detalhe), com o vídeo no timestamp. Esta é a etapa que valida a arquitetura.
3. Análises (lista) + Início.
4. Perfil (categorias + Evolução).
5. Base de Conhecimento.
6. Adaptar o `/analisar-partida` e o `perfil.md` ao banco, e aposentar o `historico.json`.

**Mudança de ordem (2026-12-11):** as telas logadas vêm primeiro, com dados fictícios (`web/src/mocks/`), e a integração com a API vem depois. Pronto: barra lateral, Início, Análises (os dois com `?mock=empty` para o estado vazio), Partida (`/analyses/2026-11-13-corrode`, com o Relatório do Claude e o do Gemini em abas), Perfil (agentes, Foco, Erros e Acertos por categoria, Evolução e linha do tempo dos Focos; `?mock=empty` para o estado vazio) e Base de Conhecimento (Princípios, Agentes e Aulas, com **dados reais**: a rota `/api/knowledge` lê `conhecimento/principios.md` e `conhecimento/aulas/*.md` no servidor; ver `lib/knowledge-parse.ts`). "Nova análise" ainda é "Em construção".

**Dados da Riot (2026-12-14):** Início, Análises, Partida e Perfil mostram as competitivas reais da HenrikDev (Conta Riot, Rank, números, Rounds, mortes, agentes e Evolução). O servidor guarda as Partidas na tabela `matches` e consulta a HenrikDev ao abrir a tela, no máximo a cada 5 minutos. O que depende da Análise continua fictício (status, Foco, Erros, Acertos, Mira, Relatórios e linha do tempo dos Focos): `web/src/lib/riot.ts` junta os dois, cada Partida real no lugar de uma fictícia. Esse arquivo e os `mocks/` saem quando a Análise pelo painel existir.

## Fase 2 (fora do escopo agora)

Hospedagem, cadastro por convite, upload de vídeo (~1,1 GB por partida de 35 min a 4000 kbps), decisão sobre cobrança e registro na Riot, e o Claude pela API como alternativa ao Gemini.
