# Configuração (uma vez só)

## 1. Instalar dependências
```
cd C:\dev\keven\valorant-coach
npm install
npm run jogo
```
`npm run jogo` baixa agentes, habilidades, armas e mapas. Rode de novo quando sair agente ou mapa novo.

## 2. Criar o `.env`
Copie `.env.example` para `.env` e preencha os itens abaixo.

### Chave do Gemini (grátis)
1. Acesse https://aistudio.google.com/apikey e entre com sua conta Google.
2. **Create API key** → copie para `GEMINI_API_KEY`.
3. Rode `npm run modelos` para ver os modelos liberados. Se o primeiro de `GEMINI_MODEL` não aparecer, reordene a lista.
4. Limites do plano grátis: aba de uso/limites no AI Studio. No plano grátis o Google pode usar o que você envia para melhorar os produtos dele.

### Chave da HenrikDev (dados da Riot, grátis)
1. Acesse https://api.henrikdev.xyz/dashboard/ (pode pedir para entrar no Discord deles).
2. **API Keys → Generate New Key** → access tier **Standard** (grátis, sai na hora; sobra para o coach, que faz 1–2 chamadas por análise) → copie para `HENRIK_API_KEY`.
   Twitch é para bots de live, Enhanced exige aprovação e Custom é pago: nenhum é necessário.

### Conta Riot
`RIOT_NAME` e `RIOT_TAG` = seu Riot ID (ex.: `Keven#BR1` → `Keven` e `BR1`). `REGION=br`.

## 3. Configurar o OBS (grátis — https://obsproject.com)
**Configurações → Saída** → no topo, **Modo de saída: Avançado** (no modo Simples o controle de taxa fica escondido) → aba **Gravação**, com **Tipo: Padrão**:
- Formato: **MKV** e, em **Configurações → Avançado → Gravação**, marque **"Remux automático para MP4"** (o MKV protege contra queda de energia; o coach usa o MP4).
- Codificador de vídeo: **NVENC H.264** (placa NVIDIA). Não use HEVC: arquivo menor, mas compatibilidade incerta com o Gemini e com players do Windows. Sem NVIDIA: AMF H.264 (AMD) ou x264.
  Se aparecer "(Usar codificador da transmissão)", troque pelo NVENC H.264.
- Controle de taxa: **CBR**, Taxa de bits **4000 Kbps** → ~1,2 GB por partida de 40 min (o limite do plano grátis é 2 GB). Predefinição: P5/Qualidade.
- Faixa de áudio: 1.

**Alternativa no modo Simples:** seção Transmissão → Taxa de bits de vídeo **4000 Kbps** e codificador NVENC H.264; seção Gravação → Qualidade **"Mesma da transmissão"**.

**Conferir:** grave 1 minuto de teste; o arquivo deve ter ~30 MB.

**Configurações → Vídeo:** resolução de saída **1920x1080**, **30 FPS** (o Gemini assiste a 1 quadro por segundo; mais FPS só aumenta o arquivo).

**Configurações → Áudio:** Áudio da área de trabalho (jogo + Discord) **e** Microfone ativos.

**Cena:** fonte **Captura de jogo** → Valorant.

**Nome do arquivo:** mantenha o padrão (`2026-11-27 21-14-03`); o coach usa esse horário para achar a partida.

**Pasta:** a mesma de `PASTA_GRAVACOES` no `.env`.

Dica: configure uma tecla de atalho para iniciar/parar a gravação e grave da seleção de agentes até o placar final, uma partida por arquivo.

## 4. Testar
```
npm run teste                      # lógica interna
npm run encontrar                  # acha sua última partida pela gravação mais recente
```
Depois, no Claude Code dentro desta pasta: `/analisar-partida`.

## 5. Painel web (em construção, ver `docs/dashboard.md`)

Precisa do Docker Desktop.

```
npm install          # instala também a API e o front (workspaces)
npm run db           # sobe o Postgres (docker compose, porta 5433)
npm run dashboard    # API em 127.0.0.1:3001 e painel em http://127.0.0.1:5173
```

- No `.env`, o painel usa `DATABASE_URL` e `DASHBOARD_SECRET_KEY` (veja o `.env.example`). A chave mestra criptografa as chaves de API salvas no painel: se ela mudar, cadastre as chaves de novo.
- No primeiro acesso, o painel pede o cadastro: essa conta vira a dona, e o cadastro fecha. Depois, preencha em **Configurações** a Conta Riot e as chaves, e rode o **Diagnóstico**.
- Esqueceu a senha: `npx tsx dashboard/api/src/cli/reset-password.ts seu@email` (na raiz do projeto).
- Testes do painel: `npm run dashboard:test` (o Postgres precisa estar rodando; os testes usam o banco `coach_test`).
