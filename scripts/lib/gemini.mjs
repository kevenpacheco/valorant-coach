import { GoogleGenAI, MediaResolution } from '@google/genai';
import { env, dormir } from './config.mjs';

let cliente;
export const ai = () => (cliente ??= new GoogleGenAI({ apiKey: env('GEMINI_API_KEY') }));

export const listaModelos = () =>
  env('GEMINI_MODEL', 'gemini-3.6-flash')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

function esperaSugeridaMs(err) {
  const m = String(err?.message ?? '').match(/retry(?:Delay)?\W{0,4}(\d+(?:\.\d+)?)s/i);
  return m ? Math.ceil(parseFloat(m[1]) * 1000) + 1000 : null;
}

/**
 * Chama o Gemini pedindo JSON no formato do schema.
 * Tenta os modelos de GEMINI_MODEL em ordem; em limite de taxa espera e tenta de novo.
 */
export async function gerarJSON({ contents, schema, baixaResolucao = true, resolucao, tentativas = 5, modelos = listaModelos() }) {
  const mediaResolution = resolucao ?? (baixaResolucao ? MediaResolution.MEDIA_RESOLUTION_LOW : undefined);
  let ultimoErro;
  for (const model of modelos) {
    for (let i = 0; i < tentativas; i++) {
      try {
        const resposta = await ai().models.generateContent({
          model,
          contents,
          config: {
            temperature: 0.2,
            responseMimeType: 'application/json',
            responseJsonSchema: schema,
            ...(mediaResolution ? { mediaResolution } : {}),
          },
        });
        const texto = resposta.text;
        if (!texto) {
          const motivo = resposta.promptFeedback?.blockReason ?? resposta.candidates?.[0]?.finishReason ?? 'desconhecido';
          throw new SyntaxError(`Resposta vazia do Gemini (motivo: ${motivo})`);
        }
        return { dados: JSON.parse(texto), modelo: model, uso: resposta.usageMetadata ?? null };
      } catch (err) {
        ultimoErro = err;
        const status = err?.status;
        const msg = String(err?.message ?? err);
        if (status === 404 || /is not found|not supported for/i.test(msg)) {
          console.warn(`  · modelo ${model} indisponível, tentando o próximo...`);
          break;
        }
        if (status === 429 && /limit:\s*0\b/.test(msg)) {
          console.warn(`  · modelo ${model} não está liberado no seu plano, tentando o próximo...`);
          break;
        }
        const sugerida = esperaSugeridaMs(err);
        if (status === 429 && sugerida > 120_000) {
          console.warn(`  · cota do modelo ${model} esgotada (volta em ~${Math.round(sugerida / 3_600_000)}h), tentando o próximo...`);
          break;
        }
        const temporario = status === 429 || status === 500 || status === 503 || status === 504 || err instanceof SyntaxError;
        if (temporario && i < tentativas - 1) {
          const espera = sugerida ?? Math.min(90_000, 10_000 * 2 ** i);
          console.warn(`  · ${status ?? 'resposta inválida'}: aguardando ${Math.round(espera / 1000)}s (tentativa ${i + 1}/${tentativas})...`);
          await dormir(espera);
          continue;
        }
        if (temporario) break;
        throw err;
      }
    }
  }
  throw ultimoErro;
}

/** Envia um vídeo local pela Files API e espera ficar ACTIVE. */
export async function enviarVideo(arquivo, mimeType) {
  let f = await ai().files.upload({ file: arquivo, config: { mimeType } });
  process.stdout.write('  processando no Google');
  while (f.state === 'PROCESSING') {
    await dormir(5000);
    process.stdout.write('.');
    f = await ai().files.get({ name: f.name });
  }
  process.stdout.write('\n');
  if (f.state === 'FAILED') throw new Error(`O Google não conseguiu processar o vídeo: ${JSON.stringify(f.error ?? {})}`);
  return f;
}

export async function buscarArquivo(name) {
  try {
    return await ai().files.get({ name });
  } catch {
    return null;
  }
}
