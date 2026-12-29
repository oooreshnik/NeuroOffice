import { VOICES } from '../data/catalog';
import type { DialogueLineItem, DialogueSpeakerItem } from '../types';

export interface ParsedDialogueResult {
  format: 'json' | 'script';
  speakers: DialogueSpeakerItem[];
  lines: DialogueLineItem[];
  totalChars: number;
  warnings: string[];
  error?: string;
}

const MAX_SPEAKERS = 4;
const MAX_LINES = 60;
const MAX_CHARS = 10000;

function resolveVoiceId(raw: unknown, usedVoices: Set<string>, fallbackIndex: number): string {
  if (typeof raw === 'string' && raw.trim()) {
    const q = raw.trim().toLowerCase();
    const byId = VOICES.find((v) => v.id.toLowerCase() === q);
    if (byId) return byId.id;
    const byRu = VOICES.find((v) => v.ruName.toLowerCase() === q);
    if (byRu) return byRu.id;
  }
  const unused = VOICES.find((v) => !usedVoices.has(v.id));
  if (unused) return unused.id;
  return VOICES[fallbackIndex % VOICES.length].id;
}

function unwrapCodeFence(input: string): string {
  const trimmed = input.trim();
  const fenceMatch = trimmed.match(/^```(?:json|js|javascript|ts|typescript|text|txt)?\s*\r?\n([\s\S]*?)\r?\n```$/i);
  if (fenceMatch) return fenceMatch[1].trim();
  const innerFence = trimmed.match(/```(?:json|js|javascript|ts|typescript)?\s*\r?\n([\s\S]*?)\r?\n```/i);
  if (innerFence) return innerFence[1].trim();
  return trimmed;
}

function normalizeSpeakerKey(name: string): string {
  return name.trim().toLowerCase();
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`;
}

function extractText(val: unknown): string {
  if (typeof val === 'string') return val.trim();
  return '';
}

function parseJsonDialogue(raw: string): ParsedDialogueResult | null {
  const cleaned = unwrapCodeFence(raw);
  if (!cleaned.startsWith('{') && !cleaned.startsWith('[')) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch (err) {
    return {
      format: 'json',
      speakers: [],
      lines: [],
      totalChars: 0,
      warnings: [],
      error: `Ошибка синтаксиса JSON: ${err instanceof Error ? err.message : 'проверьте кавычки и запятые.'}`,
    };
  }

  const warnings: string[] = [];
  const usedVoices = new Set<string>();
  const speakerByKey = new Map<string, DialogueSpeakerItem>();
  const speakers: DialogueSpeakerItem[] = [];

  const registerSpeaker = (nameRaw: unknown, voiceRaw?: unknown, styleRaw?: unknown): DialogueSpeakerItem | null => {
    const name = extractText(nameRaw).slice(0, 32);
    if (!name) return null;
    const key = normalizeSpeakerKey(name);
    const existing = speakerByKey.get(key);
    if (existing) {
      if (!existing.defaultStyle && typeof styleRaw === 'string' && styleRaw.trim()) {
        existing.defaultStyle = styleRaw.trim().slice(0, 300);
      }
      return existing;
    }
    if (speakers.length >= MAX_SPEAKERS) {
      return null;
    }
    const voice = resolveVoiceId(voiceRaw, usedVoices, speakers.length);
    usedVoices.add(voice);
    const item: DialogueSpeakerItem = {
      id: makeId('sp', speakers.length),
      speaker: name,
      voice,
      defaultStyle: typeof styleRaw === 'string' ? styleRaw.trim().slice(0, 300) : '',
    };
    speakerByKey.set(key, item);
    speakers.push(item);
    return item;
  };

  let rawLines: unknown[] = [];

  if (Array.isArray(parsed)) {
    rawLines = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    const rawSpeakers = obj.speakers ?? obj.characters ?? obj.participants;
    if (Array.isArray(rawSpeakers)) {
      let skippedSpeakers = 0;
      for (const s of rawSpeakers) {
        if (!s || typeof s !== 'object') continue;
        const so = s as Record<string, unknown>;
        const name = so.speaker ?? so.name ?? so.role ?? so.character;
        const voice = so.voice ?? so.voiceId;
        const style = so.defaultStyle ?? so.style ?? so.tone ?? so.manner;
        const reg = registerSpeaker(name, voice, style);
        if (!reg && extractText(name)) skippedSpeakers++;
      }
      if (skippedSpeakers > 0) {
        warnings.push(`В диалоге поддерживается до ${MAX_SPEAKERS} участников — лишние (${skippedSpeakers}) пропущены.`);
      }
    }

    const candidateLines = obj.lines ?? obj.dialogue ?? obj.script ?? obj.messages;
    if (Array.isArray(candidateLines)) {
      rawLines = candidateLines;
    } else {
      return {
        format: 'json',
        speakers: [],
        lines: [],
        totalChars: 0,
        warnings: [],
        error: 'В JSON не найден массив реплик ("lines").',
      };
    }
  } else {
    return {
      format: 'json',
      speakers: [],
      lines: [],
      totalChars: 0,
      warnings: [],
      error: 'Ожидается JSON-объект { speakers, lines } или массив реплик.',
    };
  }

  const lines: DialogueLineItem[] = [];
  let droppedForSpeakerLimit = 0;

  for (const item of rawLines) {
    if (!item || typeof item !== 'object') continue;
    const lo = item as Record<string, unknown>;
    const speakerName = lo.speaker ?? lo.name ?? lo.character ?? lo.role ?? '';
    const text = extractText(lo.text ?? lo.line ?? lo.content ?? lo.message).slice(0, 2000);
    const style = extractText(lo.style ?? lo.emotion ?? lo.tone ?? lo.direction).slice(0, 400);
    if (!text) continue;

    let sp = speakerByKey.get(normalizeSpeakerKey(extractText(speakerName)));
    if (!sp) {
      if (extractText(speakerName)) {
        sp = registerSpeaker(speakerName, lo.voice) ?? undefined;
        if (!sp) {
          droppedForSpeakerLimit++;
          continue;
        }
      } else if (speakers.length > 0) {
        sp = speakers[0];
      } else {
        sp = registerSpeaker('Спикер 1') ?? undefined;
      }
    }
    if (!sp) continue;

    if (lines.length >= MAX_LINES) {
      warnings.push(`Превышен лимит в ${MAX_LINES} реплик — часть строк в конце не загружена.`);
      break;
    }

    lines.push({
      id: makeId('ln', lines.length),
      speakerId: sp.id,
      text,
      style,
    });
  }

  if (droppedForSpeakerLimit > 0) {
    warnings.push(`Пропущено реплик от участников сверх лимита (${MAX_SPEAKERS}): ${droppedForSpeakerLimit}.`);
  }

  if (lines.length === 0) {
    return {
      format: 'json',
      speakers,
      lines: [],
      totalChars: 0,
      warnings,
      error: 'В JSON не найдено ни одной непустой реплики.',
    };
  }

  const totalChars = lines.reduce((sum, l) => sum + l.text.length, 0);
  if (totalChars > MAX_CHARS) {
    warnings.push(`Общий объём (${totalChars.toLocaleString('ru-RU')} символов) превышает лимит 10 000 символов.`);
  }

  return {
    format: 'json',
    speakers,
    lines,
    totalChars,
    warnings,
  };
}

function parseScriptText(raw: string): ParsedDialogueResult {
  const cleaned = unwrapCodeFence(raw);
  const rows = cleaned.split(/\r?\n/);
  const warnings: string[] = [];
  const usedVoices = new Set<string>();
  const speakerByKey = new Map<string, DialogueSpeakerItem>();
  const speakers: DialogueSpeakerItem[] = [];
  const lines: DialogueLineItem[] = [];

  let droppedForSpeakerLimit = 0;

  // Matches:
  // "Анна: текст"
  // "**Анна:** текст"
  // "Анна (тёпло, с улыбкой): текст"
  // "[Анна] (спокойно): текст"
  const lineRegex = /^\s*(?:\*{1,2})?\[?([^:\]\(\n*]{1,36}?)\]?(?:\*{1,2})?(?:\s*\(([^)]{1,180})\))?(?:\*{1,2})?\s*:\s*(.+)$/;

  for (const rawRow of rows) {
    const trimmed = rawRow.trim();
    if (!trimmed) continue;

    const match = trimmed.match(lineRegex);
    if (match) {
      const name = match[1].trim().replace(/^\*+|\*+$/g, '').slice(0, 32);
      const style = (match[2] || '').trim().slice(0, 400);
      const text = match[3].trim().slice(0, 2000);
      if (!name || !text) continue;

      const key = normalizeSpeakerKey(name);
      let sp = speakerByKey.get(key);
      if (!sp) {
        if (speakers.length >= MAX_SPEAKERS) {
          droppedForSpeakerLimit++;
          continue;
        }
        const voice = resolveVoiceId('', usedVoices, speakers.length);
        usedVoices.add(voice);
        sp = {
          id: makeId('sp', speakers.length),
          speaker: name,
          voice,
          defaultStyle: '',
        };
        speakerByKey.set(key, sp);
        speakers.push(sp);
      }

      if (lines.length >= MAX_LINES) {
        warnings.push(`Превышен лимит в ${MAX_LINES} реплик — часть строк в конце не загружена.`);
        break;
      }

      lines.push({
        id: makeId('ln', lines.length),
        speakerId: sp.id,
        text,
        style,
      });
    } else if (lines.length > 0) {
      // Continuation line appended to previous speech
      const prev = lines[lines.length - 1];
      prev.text = `${prev.text} ${trimmed}`.slice(0, 2000);
    }
  }

  if (droppedForSpeakerLimit > 0) {
    warnings.push(`Найдено более ${MAX_SPEAKERS} персонажей — пропущено реплик: ${droppedForSpeakerLimit}.`);
  }

  if (lines.length === 0) {
    return {
      format: 'script',
      speakers: [],
      lines: [],
      totalChars: 0,
      warnings,
      error: 'Не удалось распознать реплики. Используйте JSON или строки формата «Имя: текст».',
    };
  }

  const totalChars = lines.reduce((sum, l) => sum + l.text.length, 0);
  if (totalChars > MAX_CHARS) {
    warnings.push(`Общий объём (${totalChars.toLocaleString('ru-RU')} символов) превышает лимит 10 000 символов.`);
  }

  return {
    format: 'script',
    speakers,
    lines,
    totalChars,
    warnings,
  };
}

export function parseDialogueInput(raw: string): ParsedDialogueResult {
  if (!raw.trim()) {
    return {
      format: 'json',
      speakers: [],
      lines: [],
      totalChars: 0,
      warnings: [],
    };
  }
  const jsonResult = parseJsonDialogue(raw);
  if (jsonResult !== null) return jsonResult;
  return parseScriptText(raw);
}

export function exportDialogueToJson(
  speakers: DialogueSpeakerItem[],
  lines: DialogueLineItem[],
): string {
  const nameById = new Map(speakers.map((s) => [s.id, s.speaker]));
  const payload = {
    speakers: speakers.map((s) => ({
      speaker: s.speaker,
      voice: s.voice,
      ...(s.defaultStyle.trim() ? { defaultStyle: s.defaultStyle.trim() } : {}),
    })),
    lines: lines
      .filter((l) => l.text.trim().length > 0)
      .map((l) => ({
        speaker: nameById.get(l.speakerId) || speakers[0]?.speaker || 'Спикер',
        text: l.text.trim(),
        ...(l.style.trim() ? { style: l.style.trim() } : {}),
      })),
  };
  return JSON.stringify(payload, null, 2);
}

export const DIALOGUE_JSON_EXAMPLE = JSON.stringify(
  {
    speakers: [
      {
        speaker: 'Анна',
        voice: 'Kore',
        defaultStyle: 'warm curious podcast host',
      },
      {
        speaker: 'Максим',
        voice: 'Puck',
        defaultStyle: 'calm witty sound engineer',
      },
    ],
    lines: [
      {
        speaker: 'Анна',
        text: 'Всем привет! <breath> Сегодня разбираем, почему хорошая пауза работает сильнее громкой музыки.',
        style: 'welcoming energetic intro',
      },
      {
        speaker: 'Максим',
        text: '|да|, точно! Стоит убрать суету и оставить тишину на полсекунды — и фраза сразу попадает в цель.',
        style: 'relaxed confident agreement',
      },
      {
        speaker: 'Анна',
        text: 'Тогда проверим это прямо сейчас <chuckle> — поехали!',
      },
    ],
  },
  null,
  2,
);

export function buildAgentPromptForDialogue(): string {
  const voiceList = VOICES.map(
    (v) => `- ${v.id} (${v.ruName}, ${v.gender === 'female' ? 'жен.' : 'муж.'}, ${v.register.toLowerCase()} — ${v.character.toLowerCase()})`,
  ).join('\n');

  return [
    'Напиши сценарий диалога для русской студии синтеза речи «Тембр» строго в формате JSON внутри блока ```json ... ``` без лишнего текста.',
    '',
    'Формат ответа:',
    '{',
    '  "speakers": [',
    '    { "speaker": "Имя", "voice": "Kore", "defaultStyle": "краткое описание подачи на английском" }',
    '  ],',
    '  "lines": [',
    '    { "speaker": "Имя", "text": "Текст реплики на русском", "style": "эмоция именно этой реплики на английском (необязательно)" }',
    '  ]',
    '}',
    '',
    'Ограничения:',
    '- От 2 до 4 участников (speakers).',
    '- До 60 реплик (lines), суммарно не более 10 000 символов.',
    '- Имя в lines[].speaker должно точно совпадать с speakers[].speaker.',
    '',
    'Доступные живые теги внутри текста реплики:',
    '<laugh>, <chuckle>, <giggle>, <gasp>, <sigh>, <breath>, <inhale>, <exhale>, <throat_clear>, |да|, |угу|, |ага|, |точно|, |хм|',
    '',
    'Доступные голоса (voice):',
    voiceList,
    '',
    'Тема диалога: [опишите тему здесь]',
  ].join('\n');
}
