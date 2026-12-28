import type { Request, Response } from 'express';

export const STAR_MODELS = ['elevenlabs-tts-v4-turbo', 'elevenlabs-tts-v4'] as const;
export const STAR_VOICES = ['Aria','Roger','Sarah','Laura','Charlie','George','Callum','River','Liam','Charlotte','Alice','Matilda','Will','Jessica','Eric','Chris','Brian','Daniel','Lily','Bill'] as const;
export const STAR_ENDPOINT = 'https://ai.starimg.ru/v1/audio/speech';
export function starConfigured() {
  return Boolean(process.env.STARIMG_API_KEY && (process.env.STARIMG_BASE_URL || 'https://ai.starimg.ru/v1').replace(/\/$/, '') === 'https://ai.starimg.ru/v1');
}
export async function starSpeech(req: Request, res: Response) {
  if (!starConfigured()) return res.status(503).json({error:'AI STAR не настроен: проверьте STARIMG_API_KEY и STARIMG_BASE_URL в .env.local.'});
  const origin = req.get('origin');
  if (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return res.status(403).json({error:'Разрешены только локальные запросы.'});
  if (!req.is('application/json')) return res.status(415).json({error:'Нужен JSON.'});
  const body = req.body ?? {};
  const model = body.model;
  if (!STAR_MODELS.includes(model)) return res.status(400).json({error:'Выберите поддерживаемую модель ElevenLabs.'});
  const lines = body.lines;
  if (!Array.isArray(lines) || lines.length < 1 || lines.length > 60 || lines.some(l=>!l || typeof l.text !== 'string' || !l.text.trim() || l.text.length > 8000 || !STAR_VOICES.includes(l.voice)) || lines.reduce((s,l)=>s+l.text.length,0)>10000) return res.status(400).json({error:'Проверьте голоса и текст: до 60 реплик, суммарно до 10 000 символов.'});
  const audio: string[] = [];
  try {
    for (const line of lines) {
      const result = await fetch(STAR_ENDPOINT, {method:'POST',redirect:'error',signal:AbortSignal.timeout(90000),headers:{'Authorization':'Bearer '+process.env.STARIMG_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model,input:line.text.trim(),voice:line.voice,response_format:'mp3'})});
      if (!result.ok) {
        const description = result.status === 401 || result.status === 403 ? 'Проверьте доступ и ключ' : result.status === 402 ? 'Проверьте баланс' : result.status === 429 ? 'Достигнут лимит' : 'Поставщик отклонил запрос';
        return res.status(result.status >= 400 && result.status < 600 ? result.status : 502).json({error:description+'. HTTP '+result.status+'. Готовых реплик: '+audio.length+'. Повтор может списать средства.',completed:audio.length});
      }
      const bytes=Buffer.from(await result.arrayBuffer());
      if(bytes.length<4 || (bytes.subarray(0,3).toString()!=='ID3' && !(bytes[0]===255 && (bytes[1]&224)===224))) throw new Error('Invalid MP3');
      audio.push(bytes.toString('base64'));
    }
    res.setHeader('Cache-Control','no-store');
    return res.json({audio,format:'mp3'});
  } catch {
    return res.status(502).json({error:'AI STAR не вернул корректный MP3 или истёк тайм-аут. Готовых реплик: '+audio.length+'. Автоповтора нет.',completed:audio.length});
  }
}
