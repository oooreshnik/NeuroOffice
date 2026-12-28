import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, Play, Search, Square } from 'lucide-react';
import { getVoiceById, TAG_CATEGORIES, TAG_LIBRARY } from '../data/catalog';
import type { TagCategoryId, TagItem } from '../types';

interface TagsViewProps {
  activeVoiceId: string;
  onInsertTag: (token: string) => void;
  onApplyStyle: (stylePrompt: string, label: string) => void;
}

export const TagsView: React.FC<TagsViewProps> = ({
  activeVoiceId,
  onInsertTag,
  onApplyStyle,
}) => {
  const [category, setCategory] = useState<TagCategoryId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const cacheRef = useRef<Map<string, string>>(new Map());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeVoice = getVoiceById(activeVoiceId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TAG_LIBRARY.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (!q) return true;
      const hay = `${item.token} ${item.label} ${item.description} ${item.exampleText}`.toLowerCase();
      return hay.includes(q);
    });
  }, [category, query]);

  const handleCopy = async (item: TagItem) => {
    const value = item.category === 'style' && item.stylePrompt ? item.stylePrompt : item.token;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Fallback ignored in restricted clipboard contexts
    }
    setCopiedId(item.id);
    setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1400);
  };

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingId(null);
  };

  const handleTest = async (item: TagItem) => {
    setErrorMsg('');
    if (playingId === item.id) {
      stopPreview();
      return;
    }
    stopPreview();

    const cacheKey = `${item.id}:${activeVoiceId}`;
    let url = cacheRef.current.get(cacheKey);

    if (!url) {
      setLoadingId(item.id);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'single',
            model: 'gemini-3.8-flash-tts',
            voice: activeVoiceId,
            language: 'ru-RU',
            text: item.exampleText,
            style: item.stylePrompt || '',
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || 'Не удалось озвучить пример тега.');
        }
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        cacheRef.current.set(cacheKey, url);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Ошибка теста тега.');
        setLoadingId(null);
        return;
      } finally {
        setLoadingId(null);
      }
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingId(item.id);
    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
        setPlayingId(null);
      }
    };
    audio.onerror = () => setPlayingId(null);
    await audio.play().catch(() => setPlayingId(null));
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#050505] px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1280px] space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-white">Библиотека тегов</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              31 элемент для живых реакций, дыхания, бэкченелинга и режиссуры. Тест озвучивается голосом {activeVoice.ruName}.
            </p>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Поиск тега или описания"
              className="h-8 w-60 rounded-sm border border-white/15 bg-[#0C0C0C] pr-3 pl-8 text-xs text-white placeholder:text-[#68686E] focus:border-white focus:outline-none"
            />
          </div>
        </div>

        {/* Short guide */}
        <div className="grid grid-cols-1 gap-3 rounded-sm border border-white/10 bg-[#0C0C0C] p-4 text-xs text-[#A1A1AA] md:grid-cols-3">
          <div>
            <span className="font-mono text-white">&lt;тег&gt;</span> — вокальные реакции и дыхание внутри текста (включает Flash Studio).
          </div>
          <div>
            <span className="font-mono text-white">|слово|</span> — короткие разговорные отклики и паузы-поддакивания в живой речи.
          </div>
          <div>
            <span className="font-medium text-white">Стиль подачи</span> — применяется в поле «Режиссура голоса» и задаёт характер всего фрагмента.
          </div>
        </div>

        {/* Category filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          {TAG_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`h-8 rounded-sm border px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                category === cat.id
                  ? 'border-white bg-white text-black'
                  : 'border-white/12 bg-[#0C0C0C] text-[#A1A1AA] hover:border-white/30 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="rounded-sm border border-white/25 bg-[#121212] px-4 py-2.5 text-xs text-white">
            {errorMsg}
          </div>
        )}

        {/* Cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const isCopied = copiedId === item.id;
            const isLoading = loadingId === item.id;
            const isPlaying = playingId === item.id;
            const isStyle = item.category === 'style';

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-sm border border-white/10 bg-[#0C0C0C] p-4 transition-colors hover:border-white/28"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <code className="inline-block rounded-sm border border-white/15 bg-[#121212] px-2 py-0.5 font-mono text-xs text-white">
                        {item.token}
                      </code>
                      <h2 className="mt-2 text-sm font-semibold text-white">{item.label}</h2>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">{item.description}</p>
                  <p className="mt-2.5 border-t border-white/8 pt-2.5 text-xs leading-relaxed text-[#D4D4D8]">
                    {item.exampleText}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopy(item)}
                    className="inline-flex h-7 items-center gap-1 rounded-sm border border-white/12 px-2.5 text-[11px] text-[#D4D4D8] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
                  >
                    {isCopied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                    <span>{isCopied ? 'Скопировано' : 'Копия'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleTest(item)}
                    disabled={isLoading}
                    className="inline-flex h-7 items-center gap-1 rounded-sm border border-white/12 px-2.5 text-[11px] text-white transition-colors hover:border-white/35 disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <span>…</span>
                    ) : isPlaying ? (
                      <>
                        <Square className="h-2.5 w-2.5 fill-white" />
                        <span>Стоп</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-2.5 w-2.5 fill-white" />
                        <span>Тест</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      isStyle && item.stylePrompt
                        ? onApplyStyle(item.stylePrompt, item.label)
                        : onInsertTag(item.token)
                    }
                    className="ml-auto inline-flex h-7 items-center rounded-sm bg-white px-2.5 text-[11px] font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
                  >
                    {isStyle ? 'Применить стиль' : 'Вставить в текст'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
};
