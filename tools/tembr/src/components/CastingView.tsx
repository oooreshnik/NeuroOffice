import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Download, Headphones, LoaderCircle, Mic, Play, Plus, RefreshCw, Search, Square, X } from 'lucide-react';
import { STAR_VOICES } from '../data/starimg';

type VoiceId = typeof STAR_VOICES[number];
type SampleStatus = 'ready' | 'missing' | 'uncertain' | 'failed';
type Sample = { id: VoiceId; status: SampleStatus; url?: string; reason?: string };
type Character = { id: string; name: string; voice: VoiceId | null };
type Catalog = { phrase: string; model: string; voices: Sample[]; providerReady: boolean; generationBlocked: boolean };

export const CASTING_PHRASE = 'Ну что, готов? Отлично! Только обещай, что ничего не сломаешь.';
const CHARACTER_KEY = 'tembr:casting-characters:v1';
const initialCharacters: Character[] = [
  { id: 'vera', name: 'Вера', voice: null },
  { id: 'chatik', name: 'Чатик', voice: null },
  { id: 'pixel', name: 'Пиксель', voice: null },
  { id: 'courier', name: 'Паша (курьер)', voice: null },
  { id: 'kodych-neurooffice', name: 'Кодыч (Нейроофис)', voice: null },
];

const validVoice = (v: unknown): v is VoiceId => typeof v === 'string' && (STAR_VOICES as readonly string[]).includes(v);
const validStatus = (v: unknown): v is SampleStatus => ['ready', 'missing', 'uncertain', 'failed'].includes(String(v));
const cleanName = (v: string) => v.trim().replace(/\s+/g, ' ').slice(0, 60);
const nameKey = (name: string) => name.toLocaleLowerCase('ru-RU');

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
    const defaults = initialCharacters.map(c => ({ ...c, voice: valid.find(v => v.id === c.id)?.voice ?? null }));
    const defaultIds = new Set(defaults.map(c => c.id));
    const defaultNames = new Set(defaults.map(c => nameKey(c.name)));
    return [...defaults, ...valid.filter(c => !defaultIds.has(c.id) && !defaultNames.has(nameKey(c.name)))].slice(0, 100);
  } catch {
    return initialCharacters;
  }
}

function localAudioUrl(voice: VoiceId, supplied: unknown): string {
  const fallback = '/api/casting/audio/' + encodeURIComponent(voice);
  if (typeof supplied !== 'string') return fallback;
  try {
    const parsed = new URL(supplied, window.location.origin);
    if (parsed.origin === window.location.origin && parsed.pathname === fallback) return parsed.pathname + parsed.search;
  } catch { /* Use the documented local sample endpoint. */ }
  return fallback;
}

function readSample(raw: unknown, fallbackId?: VoiceId): Sample | null {
  if (!raw || typeof raw !== 'object') return null;
  const item = raw as { id?: unknown; voice?: unknown; status?: unknown; url?: unknown; reason?: unknown };
  const id = item.id ?? item.voice ?? fallbackId;
  if (!validVoice(id) || !validStatus(item.status) || (fallbackId && id !== fallbackId)) return null;
  return { id, status: item.status, ...(typeof item.reason === 'string' ? {reason:item.reason.slice(0,200)} : {}), ...(item.status === 'ready' ? { url: localAudioUrl(id, item.url) } : {}) };
}

const labels: Record<SampleStatus | 'unknown', string> = {
  ready: 'Готово',
  missing: 'Нет образца',
  uncertain: 'Проверить',
  failed: 'Сбой',
  unknown: 'Нет статуса',
};
const statusStyle: Record<SampleStatus | 'unknown', string> = {
  ready: 'border-emerald-500/25 bg-emerald-500/8 text-emerald-300',
  missing: 'border-white/10 bg-white/5 text-zinc-400',
  uncertain: 'border-amber-500/30 bg-amber-500/8 text-amber-300',
  failed: 'border-red-500/25 bg-red-500/8 text-red-300',
  unknown: 'border-white/10 bg-white/5 text-zinc-500',
};
const control = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md border border-white/15 bg-transparent px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-white/50 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-40';
const primary = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-md bg-white px-3 py-2 text-xs font-semibold text-black transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-35';
const filters = [
  { id: 'all', label: 'Все' },
  { id: 'ready', label: 'Готовые' },
  { id: 'missing', label: 'Без образца' },
  { id: 'problem', label: 'На проверке' },
] as const;
type Filter = typeof filters[number]['id'];

export function CastingView() {
  const [characters, setCharacters] = useState<Character[]>(loadCharacters);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newName, setNewName] = useState('');
  const [characterError, setCharacterError] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState('');
  const [generating, setGenerating] = useState<VoiceId | null>(null);
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [playingId, setPlayingId] = useState<VoiceId | null>(null);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const inFlight = useRef(false);
  const loadingRef = useRef(false);
  const mounted = useRef(false);
  const getVersion = useRef(0);

  const refresh = useCallback(async () => {
    if (loadingRef.current || inFlight.current) return;
    loadingRef.current = true;
    const version = ++getVersion.current;
    setFetching(true);
    setFetchError('');
    try {
      const response = await fetch('/api/casting', { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const data = await response.json() as { phrase?: unknown; model?: unknown; voices?: unknown; providerReady?: unknown; generationBlocked?: unknown };
      if (data.phrase !== CASTING_PHRASE || typeof data.model !== 'string' || !Array.isArray(data.voices)) {
        throw new Error('Неожиданный формат каталога или другая тестовая фраза');
      }
      const samples = data.voices.map(raw => readSample(raw)).filter((v): v is Sample => v !== null);
      if (new Set(samples.map(s => s.id)).size !== STAR_VOICES.length) throw new Error('Каталог голосов неполный');
      if (mounted.current && getVersion.current === version) {
        setCatalog({ phrase: CASTING_PHRASE, model: data.model, voices: samples, providerReady: data.providerReady === true, generationBlocked: Boolean(data.generationBlocked) });
      }
    } catch (error) {
      if (mounted.current && getVersion.current === version) {
        setFetchError('Не удалось получить статусы образцов. ' + (error instanceof Error ? error.message : 'Повторите проверку.'));
      }
    } finally {
      if (getVersion.current === version) {
        loadingRef.current = false;
        if (mounted.current) setFetching(false);
      }
    }
  }, []);

  const stopAudio = useCallback(() => {
    const audio = audioRef.current;
    audioRef.current = null;
    if (audio) {
      audio.pause();
      audio.onended = null;
      audio.onerror = null;
      audio.ontimeupdate = null;
      audio.onplaying = null;
      audio.removeAttribute('src');
      audio.load();
    }
    setPlayingId(null);
    setProgress(0);
  }, []);

  useEffect(() => {
    mounted.current = true;
    void refresh();
    return () => {
      mounted.current = false;
      getVersion.current++;
      loadingRef.current = false;
      const audio = audioRef.current;
      if (audio) { audio.pause(); audio.onended = null; audio.onerror = null; audio.ontimeupdate = null; audio.removeAttribute('src'); audio.load(); audioRef.current = null; }
    };
  }, [refresh]);

  useEffect(() => {
    try {
      localStorage.setItem(CHARACTER_KEY, JSON.stringify(characters));
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  }, [characters]);

  const currentCharacter = characters.find(c => c.id === selectedId);
  const samples = useMemo(() => new Map(catalog?.voices.map(s => [s.id, s]) ?? []), [catalog]);
  const readyCount = STAR_VOICES.filter(id => samples.get(id)?.status === 'ready').length;
  const visible = STAR_VOICES.filter(id => {
    const row = samples.get(id);
    return id.toLowerCase().includes(query.trim().toLowerCase()) &&
      (filter === 'all' || filter === row?.status || (filter === 'problem' && (row?.status === 'uncertain' || row?.status === 'failed')));
  });
  const assignedCount = characters.filter(c => c.voice).length;

  function addCharacter(event: React.FormEvent) {
    event.preventDefault();
    const name = cleanName(newName);
    if (!name) { setCharacterError('Введите имя персонажа.'); return; }
    if (characters.some(c => nameKey(c.name) === nameKey(name))) { setCharacterError('Такой персонаж уже есть.'); return; }
    if (characters.length >= 100) { setCharacterError('Достигнут лимит в 100 персонажей.'); return; }
    const id = 'cast-' + crypto.randomUUID();
    setCharacters(prev => [...prev, { id, name, voice: null }]);
    setSelectedId(id);
    setCharacterError('');
    setNewName('');
  }

  function assignVoice(voice: VoiceId) {
    if (!currentCharacter || samples.get(voice)?.status !== 'ready') return;
    const id = currentCharacter.id;
    setCharacters(prev => prev.map(c => c.id === id ? { ...c, voice } : c));
    setMessage('Голос ' + voice + ' назначен: ' + currentCharacter.name + '.');
  }

  async function playSample(sample: Sample) {
    if (sample.status !== 'ready') return;
    if (playingId === sample.id) { stopAudio(); return; }
    stopAudio();
    setMessage('');
    const audio = new Audio(localAudioUrl(sample.id, sample.url));
    audio.preload = 'none';
    audioRef.current = audio;
    setPlayingId(sample.id);
    audio.ontimeupdate = () => {
      if (audioRef.current === audio && Number.isFinite(audio.duration) && audio.duration > 0) setProgress(Math.max(0, Math.min(1, audio.currentTime / audio.duration)));
    };
    audio.onended = () => { if (audioRef.current === audio) stopAudio(); };
    audio.onerror = () => {
      if (audioRef.current === audio) {
        stopAudio();
        setMessage('Не удалось воспроизвести ' + sample.id + '. Проверьте наличие локального MP3.');
      }
    };
    try { await audio.play(); }
    catch {
      if (audioRef.current === audio) { stopAudio(); setMessage('Не удалось запустить ' + sample.id + '. Нажмите «Слушать» ещё раз.'); }
    }
  }

  async function generateSample(voice: VoiceId) {
    if (inFlight.current || loadingRef.current || fetchError || !catalog || !catalog.providerReady || catalog.generationBlocked) return;
    const previous = samples.get(voice)?.status;
    if (previous !== 'missing') return;
    inFlight.current = true;
    setGenerating(voice);
    setMessage('');
    try {
      const response = await fetch('/api/casting/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voice }),
      });
      const data: unknown = await response.json().catch(() => null);
      const sample = readSample(data, voice);
      if (!response.ok && [409,429,503].includes(response.status)) { if (mounted.current) setMessage('Запрос не был отправлен: проверьте доступность API и обновите статусы.'); return; }
      if (!sample || (sample.status === 'ready' && !response.ok)) throw new Error('Статус запроса не подтверждён');
      if (mounted.current) {
        setCatalog(prev => prev ? { ...prev, voices: prev.voices.map(s => s.id === voice ? sample : s) } : prev);
        setMessage(sample.status === 'ready' ? 'MP3 для ' + voice + ' готов. Нажмите «Слушать».'
          : sample.status === 'uncertain' ? 'Результат не подтверждён. Сначала проверьте статусы, не запускайте повторный запрос.'
          : sample.status === 'failed' ? 'Не удалось создать образец для ' + voice + '.' : 'Образец пока отсутствует.');
      }
    } catch {
      if (mounted.current) {
        setCatalog(prev => prev ? { ...prev, voices: prev.voices.map(s => s.id === voice ? { id: voice, status: 'uncertain' } : s) } : prev);
        setMessage('Ответ на запрос не подтверждён. Проверьте статусы; повторный запрос не отправлен.');
      }
    } finally {
      inFlight.current = false;
      if (mounted.current) setGenerating(null);
    }
  }

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#050505] px-4 py-6 md:px-8 md:py-7">
      <div className="mx-auto max-w-[1480px] space-y-5">
        <header className="flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <div className="mb-1.5 font-mono text-[10px] tracking-[.22em] text-zinc-500">TEMBR / VOICE CASTING</div>
            <h1 className="text-[27px] leading-tight font-semibold tracking-[-.035em] text-white md:text-[34px]">Кастинг голосов</h1>
            <p className="mt-1.5 max-w-[58ch] text-sm leading-relaxed text-zinc-400">Слушайте одну фразу в 20 голосах ElevenLabs / AI STAR и вручную назначайте их персонажам.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#0c0c0c] px-3 py-2 text-xs text-zinc-300">
              <span data-casting-status className={'h-1.5 w-1.5 rounded-full ' + (catalog && !fetchError ? 'bg-emerald-400' : 'bg-zinc-600')} />
              {catalog ? 'Готово ' + readyCount + ' / ' + STAR_VOICES.length + ' MP3' : fetching ? 'Загрузка статусов' : 'Статусы недоступны'}
            </span>
            <button type="button" className={control} disabled={fetching || generating !== null} onClick={() => void refresh()}>
              <RefreshCw className={'h-3.5 w-3.5 ' + (fetching ? 'animate-spin motion-reduce:animate-none' : '')} />
              Проверить образцы
            </button>
          </div>
        </header>

        <section className="rounded-xl border border-white/12 bg-[#0b0b0b] p-4 md:p-5" aria-labelledby="casting-phrase">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-[10px] tracking-[.14em] text-zinc-400"><Mic className="h-4 w-4" aria-hidden="true" /> ЕДИНАЯ ТЕСТОВАЯ ФРАЗА</div>
            <span className="break-all font-mono text-[10px] text-zinc-500">{catalog?.model || 'ElevenLabs / AI STAR'}</span>
          </div>
          <blockquote id="casting-phrase" className="text-lg leading-relaxed font-medium text-white md:text-xl">«{CASTING_PHRASE}»</blockquote>
          <p className="mt-2 text-xs leading-relaxed text-zinc-400">Слушать готовый образец можно без повторного синтеза. Запрос к API отправляется только по кнопке создания.</p>
          {catalog && (!catalog.providerReady || catalog.generationBlocked) && <p className="mt-2 text-xs text-amber-300">{!catalog.providerReady ? 'Провайдер недоступен. Готовые локальные образцы по-прежнему можно слушать.' : 'Создание образцов сейчас ограничено. Готовые MP3 доступны.'}</p>}
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/8" role="progressbar" aria-label="Готовые MP3" aria-valuenow={readyCount} aria-valuemax={STAR_VOICES.length}>
            <div className="h-full rounded-full bg-emerald-400 transition-[width] motion-reduce:transition-none" style={{ width: (readyCount / STAR_VOICES.length * 100) + '%' }} />
          </div>
        </section>

        {(fetchError || message) && <div role={fetchError ? 'alert' : 'status'} className={'rounded-md border px-4 py-3 text-xs leading-relaxed ' + (fetchError ? 'border-amber-500/30 bg-amber-500/7 text-amber-200' : 'border-white/15 bg-[#111] text-zinc-200')}>{fetchError || message}</div>}

        <div className="grid items-start gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
          <aside className="min-w-0 rounded-xl border border-white/12 bg-[#0c0c0c] p-4 lg:sticky lg:top-0" aria-label="Кастинг персонажей">
            <div className="flex items-center justify-between gap-2">
              <div><p className="font-mono text-[10px] tracking-[.15em] text-zinc-500">CAST / PROJECT</p><h2 className="mt-1 text-[17px] font-semibold">Персонажи</h2></div>
              <span className="rounded border border-white/10 px-2 py-1 font-mono text-[11px] text-zinc-400">{assignedCount}/{characters.length}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">Выберите персонажа, затем назначьте понравившийся голос.</p>
            <div className="mt-4 space-y-1.5">
              {characters.map(c => (
                <div key={c.id} data-character={c.id} className={'flex min-w-0 items-center gap-1 rounded-lg border transition-colors ' + (selectedId === c.id ? 'border-white/50 bg-white/8' : 'border-white/8 bg-[#101010] hover:border-white/25')}>
                  <button type="button" aria-pressed={selectedId === c.id} onClick={() => {setSelectedId(c.id);setMessage('');}} className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-2.5 text-left focus-visible:outline-2 focus-visible:outline-white">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-white/15 bg-[#161616] text-xs font-semibold text-zinc-300" aria-hidden="true">{Array.from(c.name)[0]}</span>
                    <span className="min-w-0 flex-1"><span className="block break-words text-xs font-semibold text-white">{c.name}</span><span className={'mt-1 block text-[11px] ' + (c.voice ? 'text-emerald-300' : 'text-zinc-500')}>{c.voice ?? 'Не назначен'}</span></span>
                    {selectedId === c.id && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white" aria-hidden="true" />}
                  </button>
                  {c.voice && <button type="button" className="mr-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-md text-zinc-500 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-white" aria-label={'Снять голос: ' + c.name} title="Снять назначение" onClick={() => setCharacters(prev => prev.map(x => x.id === c.id ? { ...x, voice: null } : x))}><X className="h-3.5 w-3.5" /></button>}
                </div>
              ))}
            </div>
            <form onSubmit={addCharacter} className="mt-4 border-t border-white/10 pt-4">
              <label htmlFor="casting-new-name" className="mb-2 block text-xs text-zinc-400">Новый персонаж</label>
              <div className="flex gap-2">
                <input id="casting-new-name" value={newName} onChange={e => {setNewName(e.target.value);setCharacterError('');}} maxLength={60} placeholder="Имя…" className="min-w-0 flex-1 rounded-md border border-white/15 bg-[#050505] px-2.5 py-2 text-xs text-white placeholder:text-zinc-600 focus:border-white focus:outline-none" />
                <button type="submit" className={control} aria-label="Добавить персонажа"><Plus className="h-4 w-4" /></button>
              </div>
              {characterError && <p role="alert" className="mt-2 text-xs text-amber-300">{characterError}</p>}
            </form>
            <p className={'mt-3 text-[11px] leading-relaxed ' + (storageError ? 'text-amber-300' : 'text-zinc-500')}>{storageError ? 'Браузер не смог сохранить назначения. Не закрывайте страницу.' : 'Назначения сохраняются в этом браузере и не меняют голоса в существующих диалогах.'}</p>
          </aside>

          <section className="min-w-0 space-y-3" aria-label="Каталог голосов ElevenLabs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div><h2 className="text-[17px] font-semibold">Голоса <span className="ml-1 font-mono text-xs font-normal text-zinc-500">{visible.length}/{STAR_VOICES.length}</span></h2>
                <p className="mt-1 text-xs text-zinc-400">{currentCharacter ? 'Назначение для: ' + currentCharacter.name : 'Выберите персонажа для назначения голоса.'}</p>
              </div>
              <div className="relative min-w-[145px] grow sm:max-w-[195px] sm:grow-0">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
                <input aria-label="Поиск голоса" value={query} onChange={e => setQuery(e.target.value)} placeholder="Найти голос" className="h-9 w-full rounded-md border border-white/15 bg-[#0c0c0c] pr-2.5 pl-8 text-xs text-white placeholder:text-zinc-500 focus:border-white focus:outline-none" />
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Фильтр образцов">
              {filters.map(item => <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} className={'rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-white ' + (filter === item.id ? 'border-white bg-white text-black' : 'border-white/12 text-zinc-400 hover:border-white/35 hover:text-white')}>{item.label}</button>)}
            </div>
            {!visible.length && <div className="rounded-xl border border-white/10 bg-[#0c0c0c] p-7 text-center text-sm text-zinc-400">Голоса с таким фильтром не найдены.</div>}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {visible.map(id => {
                const sample = samples.get(id);
                const status = sample?.status || 'unknown';
                const assigned = characters.filter(c => c.voice === id);
                const selectedVoice = currentCharacter?.voice === id;
                const isPlaying = playingId === id;
                const busy = generating === id;
                const ordinal = String(STAR_VOICES.indexOf(id) + 1).padStart(2, '0');
                return (
                  <article key={id} data-casting-voice={id} data-voice={id} data-status={status} className={'flex min-w-0 flex-col rounded-xl border bg-[#0c0c0c] p-3.5 transition-colors motion-reduce:transition-none ' + (selectedVoice ? 'border-white/55' : isPlaying ? 'border-emerald-500/40' : 'border-white/12 hover:border-white/25')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-[.12em] text-zinc-500">VOICE / {ordinal}</span>
                      <span className={'shrink-0 rounded-full border px-2 py-1 text-[10px] font-medium ' + statusStyle[status]}>{busy ? 'Синтез…' : fetching && status === 'unknown' ? 'Загрузка…' : labels[status]}</span>
                    </div>
                    <div className="mt-3 flex items-center gap-2.5">
                      <span className={'grid h-9 w-9 shrink-0 place-items-center rounded-md border ' + (isPlaying ? 'border-emerald-500/30 bg-emerald-500/7 text-emerald-300' : 'border-white/12 bg-[#151515] text-zinc-400')} aria-hidden="true"><Headphones className="h-4 w-4" /></span>
                      <div className="min-w-0"><h3 className="text-lg leading-none font-semibold tracking-[-.025em] text-white">{id}</h3><span className="mt-1 block text-[10px] text-zinc-500">ElevenLabs / AI STAR</span></div>
                    </div>
                    <div className="mt-3 min-h-7 text-[11px] leading-relaxed text-zinc-400">{assigned.length ? <span className="break-words text-emerald-300">{assigned.map(c => c.name).join(' · ')}</span> : status === 'uncertain' ? 'Неясный результат: сначала проверьте образцы.' : status === 'failed' ? 'Сбой синтеза. Повторный запуск заблокирован.' : 'Не назначен персонажам'}</div>
                    {sample?.reason && (status === 'failed' || status === 'uncertain') && <p className="mb-2 break-words text-[10px] leading-relaxed text-zinc-500">{sample.reason}</p>}
                    <div className="mb-3 h-[2px] overflow-hidden rounded-full bg-white/8"><div className="h-full bg-emerald-400" style={{ width: (isPlaying ? progress * 100 : 0) + '%' }} /></div>
                    <div className="mt-auto flex flex-wrap items-center gap-1.5">
                      {status === 'ready' && sample ? <>
                        <button type="button" data-action="play" aria-label={(isPlaying ? 'Остановить ' : 'Слушать ') + id} className={control + ' min-w-0 flex-1'} onClick={() => void playSample(sample)}>{isPlaying ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}<span>{isPlaying ? 'Стоп' : 'Слушать'}</span></button>
                        <a aria-label={'Скачать MP3 ' + id} title="Скачать локальный MP3" href={localAudioUrl(id, sample.url)} download={id + '.mp3'} className={control + ' px-2.5'}><Download className="h-3.5 w-3.5" /></a>
                      </> : status === 'missing' ? <button type="button" data-action="generate" aria-label={'Создать образец ' + id} title="Явный запрос к API AI STAR" className={control + ' flex-1'} onClick={() => void generateSample(id)} disabled={fetching || !!fetchError || generating !== null || !catalog?.providerReady || catalog.generationBlocked}>{busy ? <LoaderCircle className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" /> : <Mic className="h-3.5 w-3.5" />}<span>{busy ? 'Синтез…' : 'Создать MP3'}</span></button>
                        : <button type="button" className={control + ' flex-1'} onClick={() => void refresh()} disabled={fetching || generating !== null}><RefreshCw className="h-3.5 w-3.5" /> Проверить</button>}
                      <button type="button" data-action="assign" aria-label={'Назначить голос ' + id + (currentCharacter ? ': ' + currentCharacter.name : '')} className={primary + ' min-w-0 flex-1'} disabled={!currentCharacter || status !== 'ready' || selectedVoice} onClick={() => assignVoice(id)}>{selectedVoice ? <><Check className="h-3.5 w-3.5" /> Назначен</> : 'Назначить'}</button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
