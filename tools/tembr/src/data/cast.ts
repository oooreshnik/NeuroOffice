import humans from './humans.json';
import { STAR_VOICES } from './starimg';

type VoiceId = typeof STAR_VOICES[number];
type Character = { id: string; name: string; voice: VoiceId | null };
const CHARACTER_KEY = 'tembr:casting-characters:v1';
const initialCharacters: Character[] = [
  { id: 'vera', name: 'Вера', voice: null },
  { id: 'chatik', name: 'Чатик', voice: null },
  { id: 'pixel', name: 'Пиксель', voice: null },
  { id: 'courier', name: 'Паша (курьер)', voice: null },
  { id: 'kodych-neurooffice', name: 'Кодыч (Нейроофис)', voice: null },
  ...humans.map(({id,name,voice}) => ({ id, name, voice: STAR_VOICES.find(v=>v===voice) ?? null })),
];

const validVoice = (v: unknown): v is VoiceId => typeof v === 'string' && (STAR_VOICES as readonly string[]).includes(v);
const cleanName = (v: string) => v.trim().replace(/\s+/g, ' ').slice(0, 60);
const nameKey = (name: string) => name.toLocaleLowerCase('ru-RU').replace(/ё/g,'е');

function loadCharacters(): Character[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(CHARACTER_KEY) || 'null');
    if (!Array.isArray(saved)) return initialCharacters;
    const valid: Character[] = [];
    const ids = new Set<string>();
    const names = new Set<string>();
    for (const raw of saved) {
      if (!raw || typeof raw !== 'object' || typeof raw.id !== 'string' || typeof raw.name !== 'string') continue;
      const name = cleanName(raw.name);
      if (!name || ids.has(raw.id) || names.has(nameKey(name))) continue;
      ids.add(raw.id); names.add(nameKey(name));
      valid.push({ id: raw.id, name, voice: validVoice(raw.voice) ? raw.voice : null });
    }
    const defaults = initialCharacters.map(c => {
      const match = valid.find(v => v.id === c.id) ?? valid.find(v => nameKey(v.name) === nameKey(c.name));
      return match ? {...c, voice: match.voice} : c;
    });
    const defaultIds = new Set(defaults.map(c => c.id));
    const defaultNames = new Set(defaults.map(c => nameKey(c.name)));
    return [...defaults, ...valid.filter(c => !defaultIds.has(c.id) && !defaultNames.has(nameKey(c.name)))];
  } catch {
    return initialCharacters;
  }
}


export { humans, CHARACTER_KEY, loadCharacters, nameKey, validVoice, cleanName, type VoiceId };
export function castForDialog() {
  return new Map(loadCharacters().map(c => [nameKey(c.name), c.voice]));
}
