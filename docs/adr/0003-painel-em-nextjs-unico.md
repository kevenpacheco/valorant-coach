# 0003. Painel em um único projeto Next.js

## Contexto

O painel nasceu como dois pacotes: uma API Fastify (`dashboard/api`) e um front React com Vite (`dashboard/web`), que precisavam subir juntos, com proxy de `/api` e duas portas.

## Decisão

Um único app Next.js (App Router) em `web/`, na raiz do repositório. As rotas da API viram Route Handlers com os mesmos caminhos `/api/...` e o mesmo JSON, e as telas seguem como Client Components (o `page.tsx` de cada rota) com TanStack Query. A checagem de sessão passa a ser feita no servidor, pelo `proxy.ts`, e a barra lateral é decidida pelo estado de login (`Shell`), sem grupos de rotas.

O Next roda **auto-hospedado em Node** (`next dev` e `next start`), não em serverless: o painel precisa enxergar a pasta de gravações e o ffmpeg da máquina, e o executor de Análises (processos longos, retomados a partir de `analysis_steps` depois de uma queda) vai rodar no mesmo processo.

## Consequências

- Um `package.json`, um comando (`npm run dashboard`), uma porta (3000).
- Cada tela é o `page.tsx` da sua rota em `src/app/`, com os componentes que só ela usa na mesma pasta (`src/pages/` é reservado pelo Next, então não serve para as telas).
- Hospedar em serverless exigiria separar o executor de Análises num worker.
- O limitador de taxa é em memória: ao hospedar para vários usuários, troque por um armazenamento compartilhado.
