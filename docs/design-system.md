# Design system do painel

Como o painel (`web`) se parece e se comporta. Vale para toda tela nova. Por que o visual lembra o Valorant e o que dá ou não para usar da Riot: `docs/dashboard.md`, seção Visual.

**Fonte da verdade:** os tokens vivem em `web/src/app/(web)/globals.css` (bloco `@theme`) e os componentes em `web/src/components/ui/`. Este documento explica o porquê e as regras de uso. Para mudar um token, mude primeiro o CSS e depois atualize aqui.

## Princípios

1. **Familiar para quem joga, mas sem se passar pelo jogo.** Usamos a paleta escura e vermelha, as letras condensadas em caixa alta e os cortes angulares do Valorant. Logo, nome e fontes são próprios, e todas as páginas têm o aviso da Riot no rodapé.
2. **Legível antes de bonito.** É uma ferramenta de estudo: o texto precisa ser lido com calma, e todo par de cores de texto passa no WCAG AA (ver [Contraste](#contraste)).
3. **Fato e observação nunca se misturam.** Dado da Riot é fato, e o que o Gemini viu no vídeo é observação que pode errar (Regra de análise 1 do `CLAUDE.md`). A interface sempre mostra de onde veio cada número ou afirmação.
4. **Um destaque por vez.** O vermelho chama atenção: um botão principal por card e um Foco por tela.

## Cores

| Token | Hex | Classe Tailwind | Uso |
|---|---|---|---|
| `ink` | `#0f1923` | `bg-ink` | Fundo da página e dos campos de formulário |
| `surface` | `#16212c` | `bg-surface` | Cards e barra lateral |
| `raised` | `#1f2b37` | `bg-raised` | Hover e item ativo do menu, botão secundário |
| `line` | `#2c3a47` | `border-line` | Divisórias e bordas decorativas |
| `field-line` | `#647482` | `border-field-line` | Borda de campos de formulário (contraste mínimo de 3:1) |
| `bone` | `#ece8e1` | `text-bone` | Texto principal |
| `muted` | `#8b978f` | `text-muted` | Texto secundário, rótulos e descrições |
| `brand` | `#ff4655` | `bg-brand`, `text-brand`, `border-brand` | Ação principal, acento dos cards, **Erro**, status de falha |
| `brand-light` | `#ff6b77` | `bg-brand-light` | Hover do botão principal (clareia em vez de escurecer, para o texto escuro continuar legível) |
| `ok` | `#2fd4a3` | `text-ok` | Sucesso, **Acerto**, status "pronta" e "ok" |
| `warn` | `#f5c451` | `text-warn` | Aviso, status "interrompida", algo que falta configurar |

Regras:
- Não use cor fora desta tabela. Se precisar de uma nova, crie o token no `@theme` e documente aqui.
- Opacidade só para fundos de destaque (`bg-brand/10`, `bg-ok/10`), nunca para deixar texto mais apagado: para isso existe o `muted`.
- O verde e o vermelho também têm significado no domínio (**Acerto** e **Erro**). Não use o vermelho só para enfeitar perto de um Achado.

### Contraste

Mínimos do WCAG AA: 4,5:1 para texto normal, 3:1 para texto grande (24 px, ou 18,5 px em negrito) e para bordas de componentes.

| Texto sobre fundo | Razão | Pode usar em |
|---|---|---|
| `bone` sobre `ink`, `surface` ou `raised` | 14,5 / 13,4 / 11,8 | Qualquer texto |
| `muted` sobre `ink` ou `surface` | 5,9 / 5,4 | Qualquer texto |
| `muted` sobre `raised` | 4,7 | Qualquer texto (no limite) |
| `brand` sobre `ink` ou `surface` | 5,3 / 4,9 | Qualquer texto |
| `ok` e `warn` sobre `surface` | 8,6 / 10,0 | Qualquer texto |
| `ink` sobre `brand` | 5,3 | Qualquer texto (é o texto do botão principal) |
| `ink` sobre `brand-light` | 6,4 | Qualquer texto (hover do botão principal) |
| branco sobre `brand` | 3,4 | **Só texto grande**: no botão, use `ink` |
| `muted` a 70% sobre `ink` | 3,5 | **Não use para texto** |
| `line` sobre `ink` ou `surface` | 1,5 / 1,4 | **Só divisória decorativa**, nunca como borda de campo |
| `field-line` sobre `ink` ou `surface` | 3,7 / 3,4 | Borda de campo |

## Tipografia

| Papel | Fonte | Classes | Onde |
|---|---|---|---|
| Display | **Oswald** 500 e 700 | `font-display uppercase tracking-wide` | Títulos (`h1`–`h3` já vêm assim), botões, menu, logo |
| Texto | **Barlow** 400, 500 e 600 | `font-sans` (padrão do `body`) | Todo o resto |
| Código e dados técnicos | monoespaçada do sistema | `font-mono` | Nomes de modelo, caminhos de pasta |

Oswald e Barlow substituem a Tungsten e a DIN Next, que são comerciais. Só esses pesos são carregados (`@fontsource`): para usar outro, importe-o no `index.css` antes.

Escala:

| Uso | Classe |
|---|---|
| Título da página (`h1`) | `text-3xl` |
| Título de card (`CardTitle`) | `text-lg` |
| Título da tela de login e cadastro | `text-2xl leading-[29px]` |
| Texto corrido | `text-base` |
| Descrição, texto secundário | `text-sm text-muted` |
| Rótulo de campo (`Label`) | `text-xs leading-[17px] font-semibold uppercase tracking-wider text-muted` |
| Ajuda abaixo do campo | `text-xs leading-[17px] text-muted` |
| Aviso da Riot no rodapé | `text-[11px] leading-[15px]`, até 640 px de largura, `px-10 py-4` |

Números de métricas (KDA, ACS, HS%, RR) usam `tabular-nums`, para as colunas alinharem. Timestamps de vídeo sempre em `MM:SS` (ou `H:MM:SS`), como nos Relatórios.

## Forma, espaço e layout

- **Sem cantos arredondados.** O corte angular vem das utilidades do `index.css`:
  - `chamfer`: corte de 10 px no canto superior direito e no inferior esquerdo. Para cards.
  - `chamfer-sm`: o mesmo corte com 6 px. Para botões.
- **Acento vermelho à esquerda** (`border-l-2 border-brand`) marca o que tem dono ou foco: card, item ativo do menu e alerta. Não use em mais nada.
- **Espaço:** escala padrão do Tailwind (múltiplos de 4 px).
  - Página: `px-10 py-8`. Card: `p-6`.
  - Entre cards: `gap-6`. Entre campos de um formulário: `gap-4`. Entre rótulo e campo: `mb-1.5` (já no `Label`).
- **Estrutura:**
  - Barra lateral (`w-60`, sem bordas) com o fundo até o fim da página. Logo, menu e o e-mail com o botão Sair ficam presos na janela (`sticky top-0 h-screen`).
  - Telas logadas têm **uma coluna só**, com 960 px de largura máxima, centralizada, e o rodapé da Riot logo depois do conteúdo (já no `Layout`).
  - Telas de login e cadastro: `max-w-sm`.

## Desenho no Penpot

Projeto **Valorant Coach**, arquivo [**Painel**](https://design.penpot.app/?screen=workspace&team-id=9f31952d-2d54-8169-8006-087dd5a6f21a&file-id=b91b2e38-9f03-8106-8009-134a456bdac1&page-id=b91b2e38-9f03-8106-8009-134a456bdac2) (o link abre o editor e exige login no Penpot; para um cliente, gere o link pelo **Share** do modo de visualização): a página "Design System" tem tokens, componentes e padrões; a página "Screens" tem as telas (Início, Análises, Partida, Perfil e Base de Conhecimento, desenhadas antes do código, e Login, Cadastro e Configurações, desenhadas a partir dele). Se o Penpot e este documento divergirem, vale o documento (e, para tokens e componentes já implementados, o código).

## Ícones

[Lucide](https://lucide.dev) (`lucide-react`), traço padrão.
- Tamanhos: `h-6 w-6` na barra lateral, `h-4 w-4` junto de texto, `h-5 w-5` em status.
- Ícone decorativo leva `aria-hidden`. Ícone sem texto ao lado precisa de `aria-label`.
- Status usa ícone **e** cor, nunca só cor: `CheckCircle2` (ok), `CircleAlert` (aviso), `CircleX` (erro).

## Componentes

Todos em `web/src/components/ui/`, no estilo do shadcn/ui (`cva` + `cn`). O `components.json` já está configurado, então `npx shadcn add <componente>` funciona; depois adapte o componente a estes tokens (sem `rounded`, com `chamfer`).

### Button

```tsx
<Button>Salvar</Button>                              // primary (padrão)
<Button variant="secondary">Cancelar</Button>
<Button variant="ghost" size="sm">Remover</Button>
```

| Variante | Quando |
|---|---|
| `primary` | A ação principal do card ou da tela. Uma só por card. Vermelho com texto `ink` (o branco não passa no contraste). |
| `secondary` | Ação alternativa de mesmo peso (ex.: Cancelar). |
| `ghost` | Ação discreta ou destrutiva de baixo risco (ex.: Remover chave). |

Tamanhos: `md` (40 px de altura, padrão) e `sm` (32 px, em listas e tabelas). O contorno de foco fica **dentro** do botão (`outline-offset` de -4 px), porque o corte do `chamfer-sm` esconderia um contorno por fora: `ink` no `primary`, `bone` nos outros. Enquanto a ação roda, desabilite o botão e troque o texto ("Salvando…", "Testando…").

### Input, Select e Label

```tsx
<Label htmlFor="riot-name">Nome</Label>
<Input id="riot-name" required />
```

Todo campo tem um `Label` ligado pelo `htmlFor`, e placeholder nunca substitui o rótulo. Chave de API usa `type="password"` e `autoComplete="off"`.

Senha usa `PasswordInput`, com `autoComplete` `current-password` ou `new-password`. Ele tem o olho à direita para mostrar e esconder o que foi digitado. No cadastro, a senha é pedida duas vezes; se forem diferentes, o `Alert` "As senhas não são iguais." aparece e nada é enviado.

```tsx
<PasswordInput id="password" autoComplete="new-password" required />
```

### Card

```tsx
<Card>
  <CardTitle>Conta Riot</CardTitle>
  <CardDescription>O Riot ID de onde vêm o Rank e as Partidas.</CardDescription>
  {/* conteúdo */}
</Card>
```

Um card é um assunto. Título curto e substantivo; a descrição diz para que serve, em uma frase.

### Alert

```tsx
<Alert>{errorText(error)}</Alert>   // erro: role="alert"
<Alert tone="ok">Salvo.</Alert>     // sucesso: role="status"
```

Aparece logo acima do botão que causou a mensagem.

### Skeleton

```tsx
<PageSkeleton>                                        // a página inteira enquanto carrega
  <Skeleton className="h-10 w-10" />                  // imagem, botão, campo
  <SkeletonLine className="h-[17px]" width="w-16" />  // uma linha de texto
</PageSkeleton>
```

- Texto fixo (título, rótulo, cabeçalho de tabela) aparece de verdade; só o que vem dos dados vira bloco.
- O skeleton tem o mesmo tamanho do conteúdo, para a página não pular. Por isso fica no arquivo do componente que ele imita e reusa as classes dele.
- O que pode não existir (ex.: Análise em andamento) fica de fora, e página longa só vai até a primeira dobra.
- Blocos em `bg-line` (o `raised` quase some sobre os cards), com `animate-pulse`, parado para quem pede menos movimento.
- `PageSkeleton` avisa "Carregando…" ao leitor de tela.

### Logo, Footer e Layout

- `Logo`: mira vermelha + nome do painel (`APP_NAME`, em `web/src/lib/app.ts`).
- `Footer`: aviso obrigatório da Riot. Toda página tem, inclusive login e cadastro.
- `Layout`: barra lateral + conteúdo. Item novo do menu entra no array `NAV`.

## Padrões do domínio

| Situação | Como mostrar |
|---|---|
| **Fato** (dado da Riot) | Texto normal. Quando houver dúvida de origem, uma etiqueta "Riot". |
| **Observação** (Gemini) | Etiqueta "Gemini" ou "vídeo". Afirmação de evidência fraca escrita com "parece" (como no Relatório). |
| **Erro** | Acento `brand`, sempre com timestamp, Princípio (id, ex.: `POS-02`) e como corrigir. |
| **Acerto** | Acento `ok`, com timestamp e Princípio. |
| **Foco** | Card em destaque no topo, único na tela, com o **Treino** logo abaixo. |
| **Timestamp** | Link que abre o vídeo naquele momento. Formato `MM:SS`. |
| **Rank** | Ícone + nome em português (do valorant-api) + RR em `text-muted`. |
| **Status da Análise** | na fila: `muted` · rodando: `bone` com indicador de progresso · interrompida: `warn` · falhou: `brand` · pronta: `ok`. Sempre com ícone e texto. |
| **Diagnóstico** | Um item por verificação: ícone de status, nome em negrito e a mensagem em `text-sm text-muted`. |
| **Carregando** | Skeleton da página (ver [Skeleton](#skeleton)). Botão em ação segue com o texto trocado ("Salvando…", "Testando…"). |
| **Lista vazia** | Uma frase dizendo o que falta e a ação que resolve (ex.: "Nenhuma Partida analisada. Nova análise"). |
| **Erro da API** | `Alert` com o texto traduzido do código (`errors.<code>`). Nunca mostre stack ou JSON cru. |
| **Falta configurar** | `SetupNotice`: card com acento `warn`, um item para cada coisa que falta e o link que abre Configurações já no campo. No Início, a estrutura da página continua abaixo, com "—" no lugar dos dados e sem "Nova análise". Em Análises e Perfil, só o título e o aviso. |
| **Origem** de um Achado | Etiquetas no cabeçalho do card. Se qualquer parte da afirmação vem do vídeo, o card leva "Gemini", mesmo que o resto venha da Riot. |
| **Card de Achado** | Cabeçalho (timestamp com ícone `Play` na cor do acento, Princípios, origem), título, o que aconteceu e, por fim, "Como corrigir" (Erro) ou "Por que repetir" (Acerto). Duas colunas com `gap-6`. |
| **Métrica** | Card com `chamfer`, sem acento: rótulo no estilo de `Label` e valor em `font-display text-3xl tabular-nums`. Em linha, no topo da Partida. |
| **Relatórios em abas** | Uma aba por Relatório (Claude e Gemini), o principal primeiro. Ativa: `bg-raised text-bone`; inativa: `text-muted`. Título em `font-display` caixa alta. |
| **Vídeo da Partida** | Player na largura do conteúdo, fundo preto, acima dos Achados. O timestamp leva o player àquele momento. |
| **Mira** | Uma frase de resumo, dizendo de onde vêm os números, e a tabela Tempo · Movimento · Altura da mira. |
| **Rounds** | Faixa com um quadrado por Round: número e `V`/`D`, em `ok` ou `brand` sobre o fundo a 10% (letra e cor, nunca só cor). Abaixo, a legenda dos lados e a tabela Round · Tempo · Sua morte, com os Rounds perdidos em que você morreu. |
| **Tabela** | Cabeçalho no estilo de `Label`, linhas em `text-sm` alternando `bg-surface` e o fundo da página. Sem bordas. Linha de grupo (ex.: categoria de Princípio) em `bg-raised`, com o nome em `font-display` caixa alta. |
| **Tendência de Erro ou Acerto** | Ícone e texto: "melhorando" (`ok`, `TrendingUp`), "piorando" (`brand`, `TrendingDown`), "igual" (`muted`, `Minus`) e "primeira vez" (`muted`, `Plus`). A palavra fala do jogador, não da frequência: um Erro que aparece menos está "melhorando". |
| **Gráfico de Evolução** | Um card por métrica (sem acento), um eixo só: rótulo, valor da última Partida e média. Linha `bone` de 2 px, marcas de 8 px ou mais, grade `line`, datas no eixo. Nada de `brand` ou `ok` na linha. Dica ao passar o mouse: data, mapa e valor. |
| **Linha do tempo dos Focos** | Do mais novo para o mais antigo: marcador quadrado (`brand` no atual, `field-line` nos outros), data e mapa em que foi definido, o Foco e quantas Partidas durou. |

### Página Perfil

Conteúdo com 960 px de largura, com `gap-6` entre os blocos (e `gap-4` entre o título de uma seção e o conteúdo):

1. Título e a Conta Riot (ícone do Rank, Riot ID, Rank e RR).
2. Um card por agente jogado (retrato, nome, "3 Partidas · 2 V · 1 D"), em 3 colunas.
3. O Foco atual com o Treino.
4. **Erros e Acertos**: tabela por categoria de Princípio (as 7, mesmo vazias: "Nada registrado"). Cada Erro ou Acerto conta na categoria do primeiro Princípio. Erros antes dos Acertos e, em cada tipo, o mais frequente primeiro. A zebra recomeça em cada categoria.
5. **Evolução**: 4 gráficos (ACS, HS%, mortes isoladas e trocadas), 2 por linha com `gap-x-6 gap-y-4`.
6. **Linha do tempo dos Focos** e o rodapé da Riot.

Em telas estreitas a tabela mantém 800 px e rola na horizontal dentro do próprio bloco.

### Página Análises

Conteúdo com 960 px de largura, com `gap-6` entre os blocos:

1. Título e o botão "Nova análise".
2. A última Partida com a Análise pronta: arte do mapa (140 px de altura), agente, data, status, números e "Ver Relatório".
3. Tabela de Partidas, da mais nova para a mais antiga, com o status de cada Análise (`AnalysisStatus`). A linha inteira abre a Partida, e a interrompida tem o botão "Retomar".
4. Rodapé da Riot.

### Página Partida

Conteúdo com 960 px de largura máxima, centralizado, com `gap-6` entre os blocos, nesta ordem:

1. Título (mapa · agente · resultado e placar), data, modo e Rank, com o status da Análise à direita.
2. Métricas: KDA, ACS, ADR, HS% e mortes isoladas.
3. **Foco** com o **Treino**.
4. Abas dos Relatórios.
5. Vídeo.
6. Erros que mais custaram.
7. Acertos.
8. Mira.
9. Rounds.
10. Rodapé da Riot.

### Página Perfil

Conteúdo com 960 px de largura, com `gap-6` entre os blocos, nesta ordem:

1. Título, com a Conta Riot (Rank e RR) à direita.
2. Um card por agente: retrato, número de Partidas, vitórias e derrotas.
3. **Foco** com o **Treino**.
4. **Erros** e **Acertos** numa tabela agrupada pelas 7 categorias de Princípio: nome com o detalhe da última vez, Princípios, em quantas Partidas apareceu, última vez e tendência. Cada Erro ou Acerto entra uma vez, na categoria do primeiro Princípio. Categoria vazia mostra "Nada registrado".
5. Evolução: ACS, HS%, mortes isoladas e mortes trocadas, em duas colunas.
6. Linha do tempo dos Focos.
7. Rodapé da Riot.

### Página Base de Conhecimento

Só leitura. Conteúdo com 960 px de largura, com `gap-6` entre os blocos: título com a contagem de Princípios, checklists e Aulas à direita, e três abas (o mesmo padrão dos Relatórios).

- **Princípios:** atalhos por categoria e uma tabela agrupada pelas 7 categorias (id, nome com a regra em uma linha, número de Aulas ou "Sem Aula"). A linha abre no lugar, com acento `brand`, e mostra a regra, "Na gravação" e as Aulas de origem com o minuto.
- **Agentes:** à esquerda, os agentes com checklist agrupados por papel; à direita, o checklist do agente escolhido, com Princípios e Aula de cada item. Aula lida por modelo mais fraco leva `warn` com ícone ("pouco confiável").
- **Aulas:** como acrescentar (`/adicionar-aula`) e uma tabela com título (link para o vídeo), canal e agentes, Princípios que saíram dela e a data em que foi lida.

Os dados são os de `conhecimento/`, lidos pelo `lib/knowledge-parse.ts` (com testes). O desenho traz textos resumidos à mão; no código valem estas regras:

- **Resumo da linha** = primeira frase da regra do Princípio (uma linha, com reticências). Aberta, a linha mostra a regra inteira.
- **"N Aulas"** conta Aulas diferentes, não minutos: dois trechos da mesma Aula valem uma.
- **Zebra:** a linha aberta fica fora da contagem, como no desenho.
- **Checklist:** o título é o trecho em negrito do item; os Princípios são os ids entre parênteses; todas as fontes do item aparecem (o desenho mostra uma).
- **Aula "pouco confiável"** é a lida por modelo `lite`. O canal aparece com um nome só (`frttt`, `Saadhak`) e "Canal desconhecido" quando o arquivo não tem.
- **Princípios de uma Aula** vêm de cruzar o vídeo da Aula com as fontes de `principios.md` (aceita `watch?v=` e `youtu.be/`).

## Textos

- Todo texto da interface fica em `web/src/i18n/pt-BR.ts` e é lido com `t('chave')`. Nada de texto solto nos componentes. Códigos que vêm da API (`errors.*`, `settings.diagnostics.codes.*`) são traduzidos com `tDynamic`.
- Termos do domínio com inicial maiúscula e exatamente como no `GLOSSARY.md`: **Partida**, **Round**, **Análise**, **Relatório**, **Achado**, **Erro**, **Acerto**, **Foco**, **Treino**, **Princípio**, **Rank**, **Conta Riot**. Respeite o `_Avoid_` (ex.: nunca "elo", nunca "análise" no lugar de Relatório).
- Tom: direto, em português do Brasil, em frases curtas. Diga o que fazer ("Rode npm run jogo"), não só o que deu errado.
- Datas com `toLocaleString('pt-BR')`.

## Arte do Valorant

- **Só pelo `web/src/assets/game.ts`.** Nenhum outro arquivo busca imagem do valorant-api.com. Assim dá para trocar ou remover toda a arte num ponto só, se o painel um dia for pago.
- **Pode:** ícones e retratos de agentes, mapas, armas e Ranks.
- **Não pode:** o logo do Valorant ou da Riot, as fontes Tungsten e DIN Next, e qualquer coisa que faça o painel parecer oficial.
- O aviso da Riot no rodapé é obrigatório em toda página.

## Acessibilidade

- Contraste mínimo AA (tabela acima).
- Foco visível em todo elemento interativo. O padrão global é `outline-2 outline-offset-2 outline-brand` no `:focus-visible`. Elemento com `chamfer` ou `chamfer-sm` precisa do contorno por dentro (ver Button), porque o `clip-path` corta o que fica do lado de fora.
- Texto nunca com opacidade reduzida (`text-muted/70` e afins): o contraste cai abaixo do mínimo.
- Tudo funciona pelo teclado. Ação é `<button>`, navegação é `<a>`/`NavLink`; nunca `div` clicável.
- Status nunca só por cor (ícone + texto).
- Mensagens dinâmicas com `role="alert"` (erro) ou `role="status"` (sucesso), já no `Alert`.

## Como evoluir

- **Token novo:** acrescente no `@theme` do `index.css`, depois na tabela de Cores, com o par de contraste.
- **Componente novo:** em `components/ui/`, com `cva` para as variantes e `cn` para juntar classes; documente aqui com um exemplo e a regra de quando usar.
- **Padrão novo do domínio** (ex.: card de Achado, linha do tempo de Rounds): desenhe uma vez, registre na tabela de Padrões do domínio e reaproveite.
