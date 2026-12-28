import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { starConfigured, starSpeech } from './starimg';
import { registerCastingRoutes } from './casting';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Main Gemini client for text direction tasks
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'not-configured',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS models
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || 'not-configured',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const ALLOWED_VOICES = new Set([
  'Kore',
  'Puck',
  'Charon',
  'Fenrir',
  'Zephyr',
  'Aoede',
  'Leda',
  'Orus',
  'Callirrhoe',
  'Enceladus',
  'Algieba',
  'Sulafat',
]);

const ALLOWED_SINGLE_MODELS = new Set([
  'gemini-3.8-flash-lite-tts',
  'gemini-3.8-flash-tts',
]);

interface DialogueSpeaker {
  speaker: string;
  voice: string;
}

interface DialogueLine {
  speaker: string;
  text: string;
  style?: string;
}

function getStatusCode(err: unknown): number | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as Record<string, unknown>;
  if (typeof e.status === 'number') return e.status;
  if (typeof e.code === 'number') return e.code;
  if (e.response && typeof e.response === 'object') {
    const resp = e.response as Record<string, unknown>;
    if (typeof resp.status === 'number') return resp.status;
  }
  const msg = typeof e.message === 'string' ? e.message : '';
  const match = msg.match(/\b(400|401|403|404|429|500|502|503|504)\b/);
  return match ? Number(match[1]) : undefined;
}

function formatRussianError(err: unknown): { status: number; message: string } {
  const code = getStatusCode(err);
  const rawMessage = err instanceof Error ? err.message : String(err);

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message: 'Серверный ключ API не настроен. Проверьте переменную GEMINI_API_KEY в разделе Settings > Secrets.',
    };
  }

  if (code === 403 || code === 401 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(rawMessage)) {
    return {
      status: code === 401 ? 401 : 403,
      message: 'Недействительный ключ API или нет доступа к модели. Проверьте ключ в панели Settings > Secrets.',
    };
  }

  if (code === 429 || /RESOURCE_EXHAUSTED|quota/i.test(rawMessage)) {
    return {
      status: 429,
      message: 'Превышен лимит запросов к сервису синтеза. Подождите немного или проверьте тарифный план в Settings > Secrets.',
    };
  }

  if (code === 404 || /NOT_FOUND/i.test(rawMessage)) {
    return {
      status: 404,
      message: 'Выбранная модель озвучивания недоступна в текущем регионе или версии API.',
    };
  }

  if (code === 400 || /INVALID_ARGUMENT/i.test(rawMessage)) {
    return {
      status: 400,
      message: `Некорректный запрос к модели озвучивания. Попробуйте изменить текст или параметры подачи. (${rawMessage.slice(0, 140)})`,
    };
  }

  if (code === 500 || code === 502 || code === 503 || code === 504) {
    return {
      status: 503,
      message: 'Сервис синтеза временно перегружен. Повторите попытку через несколько секунд.',
    };
  }

  return {
    status: 500,
    message: `Ошибка синтеза речи: ${rawMessage.slice(0, 180)}`,
  };
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const code = getStatusCode(err);
      const isTransient = code === 500 || code === 502 || code === 503 || code === 504;
      if (!isTransient || attempt === maxRetries) {
        throw err;
      }
      const delay = 600 * Math.pow(2, attempt);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastErr;
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, providers: { google: Boolean(process.env.GEMINI_API_KEY), starimg: starConfigured() }, defaultProvider: process.env.TEMBR_PROVIDER === 'starimg' ? 'starimg' : 'google' });
  });

  app.post('/api/starimg/tts', starSpeech);
  registerCastingRoutes(app, { root: path.resolve(__dirname, 'exports', 'casting-v2') });

  app.use('/api/tts', (_req, res, next) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Ключ Gemini API не настроен. Добавьте GEMINI_API_KEY в файл .env.local и перезапустите студию.' });
      return;
    }
    next();
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const mode = body.mode === 'dialogue' ? 'dialogue' : 'single';

      if (mode === 'single') {
        const requestedModel = typeof body.model === 'string' ? body.model : 'gemini-3.8-flash-lite-tts';
        const model = ALLOWED_SINGLE_MODELS.has(requestedModel)
          ? requestedModel
          : 'gemini-3.8-flash-lite-tts';

        const voice = typeof body.voice === 'string' && ALLOWED_VOICES.has(body.voice)
          ? body.voice
          : 'Kore';

        const language = sanitizeText(body.language, 24) || 'ru-RU';
        const text = sanitizeText(body.text, 8000);
        const style = sanitizeText(body.style, 800);

        if (!text) {
          res.status(400).json({ error: 'Введите текст для озвучивания.' });
          return;
        }

        const interaction = await withRetry(() =>
          audioAi.interactions.create({
            model,
            input: [
              {
                type: 'text',
                text,
                ...(style
                  ? {
                      annotations: [
                        {
                          type: 'speech_metadata' as const,
                          style,
                        },
                      ],
                    }
                  : {}),
              },
            ],
            response_format: { type: 'audio' },
            generation_config: {
              speech_config: [
                {
                  language,
                  voice,
                },
              ],
            },
            store: false,
          }),
        );

        const audioData = interaction.output_audio?.data;
        if (!audioData) {
          res.status(502).json({ error: 'Модель не вернула аудиоданные. Попробуйте переформулировать текст.' });
          return;
        }

        const wavBuffer = Buffer.from(audioData, 'base64');
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Content-Length', String(wavBuffer.length));
        res.setHeader('Cache-Control', 'no-store');
        res.send(wavBuffer);
        return;
      }

      // Dialogue mode (always gemini-3.8-flash-tts)
      const rawSpeakers = Array.isArray(body.speakers) ? (body.speakers as DialogueSpeaker[]) : [];
      const rawLines = Array.isArray(body.lines) ? (body.lines as DialogueLine[]) : [];

      const speakers = rawSpeakers
        .slice(0, 4)
        .map((s) => ({
          speaker: sanitizeText(s?.speaker, 40),
          voice: typeof s?.voice === 'string' && ALLOWED_VOICES.has(s.voice) ? s.voice : 'Kore',
        }))
        .filter((s) => s.speaker.length > 0);

      if (speakers.length === 0) {
        res.status(400).json({ error: 'Добавьте хотя бы одного участника диалога.' });
        return;
      }

      const validSpeakerNames = new Set(speakers.map((s) => s.speaker));
      let totalChars = 0;

      const lines = rawLines
        .slice(0, 60)
        .map((l) => {
          const speaker = sanitizeText(l?.speaker, 40);
          const text = sanitizeText(l?.text, 2000);
          const style = sanitizeText(l?.style, 400);
          return { speaker, text, style };
        })
        .filter((l) => l.speaker && l.text && validSpeakerNames.has(l.speaker));

      if (lines.length === 0) {
        res.status(400).json({ error: 'Добавьте хотя бы одну реплику с текстом.' });
        return;
      }

      for (const line of lines) {
        totalChars += line.text.length;
      }
      if (totalChars > 10000) {
        res.status(400).json({ error: 'Общий объём диалога превышает 10 000 символов.' });
        return;
      }

      const inputBlocks = lines.map((line) => ({
        type: 'text' as const,
        text: `${line.speaker}: ${line.text}`,
        annotations: [
          {
            type: 'speech_metadata' as const,
            speaker: line.speaker,
            ...(line.style ? { style: line.style } : {}),
          },
        ],
      }));

      const interaction = await withRetry(() =>
        audioAi.interactions.create({
          model: 'gemini-3.8-flash-tts',
          input: inputBlocks,
          response_format: { type: 'audio' },
          generation_config: {
            speech_config: {
              speakers: speakers.map((s) => ({
                speaker: s.speaker,
                voice: s.voice,
              })),
            },
          },
          store: false,
        }),
      );

      const audioData = interaction.output_audio?.data;
      if (!audioData) {
        res.status(502).json({ error: 'Модель не вернула аудиоданные для диалога.' });
        return;
      }

      const wavBuffer = Buffer.from(audioData, 'base64');
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Content-Length', String(wavBuffer.length));
      res.setHeader('Cache-Control', 'no-store');
      res.send(wavBuffer);
    } catch (err) {
      const { status, message } = formatRussianError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/tts/design-style', async (req: Request, res: Response) => {
    try {
      const body = req.body ?? {};
      const description = sanitizeText(body.description, 500);
      const voiceName = sanitizeText(body.voiceName, 40) || 'Kore';
      const language = sanitizeText(body.language, 24) || 'ru-RU';

      if (!description) {
        res.status(400).json({ error: 'Опишите желаемый характер или манеру речи.' });
        return;
      }

      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          system_instruction:
            'You are a voice director for a professional TTS studio. Convert a short Russian voice direction idea into a concise, precise single-line English style instruction suitable for speech_metadata.style (max 220 characters, describing tone, timbre, pacing, energy, mic feel, emotion without quoting dialogue) and a short Russian summary (max 120 characters).',
          input: `Voice base: ${voiceName}. Target language: ${language}. Direction idea (Russian): "${description}"`,
          generation_config: {
            thinking_level: 'low',
          },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                style: {
                  type: 'string',
                  description: 'Concise single-line English instruction for speech_metadata.style',
                },
                summaryRu: {
                  type: 'string',
                  description: 'Short Russian summary of the created voice direction',
                },
              },
              required: ['style', 'summaryRu'],
            },
          },
          store: false,
        }),
      );

      const raw = interaction.output_text?.trim() || '{}';
      let parsed: { style?: string; summaryRu?: string } = {};
      try {
        parsed = JSON.parse(raw);
      } catch {
        parsed = { style: raw.slice(0, 240), summaryRu: description.slice(0, 120) };
      }

      res.json({
        style: String(parsed.style || '').trim(),
        summaryRu: String(parsed.summaryRu || description).trim(),
      });
    } catch (err) {
      const { status, message } = formatRussianError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '127.0.0.1', () => {
    console.log(`Tembr studio server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
