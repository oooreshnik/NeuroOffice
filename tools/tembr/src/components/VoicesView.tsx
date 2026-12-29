import React, { useMemo, useRef, useState } from 'react';
import { Check, Play, Search, Square } from 'lucide-react';
import { VOICES } from '../data/catalog';
import type { VoiceProfile } from '../types';
import { SignatureBars } from './SignatureBars';

interface VoicesViewProps {
  selectedVoiceId: string;
  onSelectVoice: (voiceId: string) => void;
  language: string;
}

type GenderFilter = 'all' | 'female' | 'male';

const ProfileBar: React.FC<{ label: string; value: number }> = ({ label, value }) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-[#A1A1AA]">{label}</span>
      <span className="font-mono text-[#71717A] tabular-nums">{value}</span>
    </div>
    <div className="h-[2px] w-full bg-white/10">
      <div className="h-full bg-white" style={{ width: `${value}%` }} />
    </div>
  </div>
);

export const VoicesView: React.FC<VoicesViewProps> = ({
  selectedVoiceId,
  onSelectVoice,
  language,
}) => {
  const [query, setQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<GenderFilter>('all');
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const cacheRef = useRef<Map<string, string>>(new Map());
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return VOICES.filter((v) => {
      if (genderFilter !== 'all' && v.gender !== genderFilter) return false;
      if (!q) return true;
      const hay = `${v.ruName} ${v.id} ${v.register} ${v.character} ${v.description} ${v.tags.join(' ')}`.toLowerCase();
      return hay.includes(q);
    });
  }, [query, genderFilter]);

  const stopPreview = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setPlayingId(null);
  };

  const handlePreview = async (voice: VoiceProfile) => {
    setErrorMsg('');
    if (playingId === voice.id) {
      stopPreview();
      return;
    }
    stopPreview();

    const cacheKey = `${voice.id}:${language}`;
    let url = cacheRef.current.get(cacheKey);

    if (!url) {
      setLoadingId(voice.id);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'single',
            model: 'gemini-3.8-flash-lite-tts',
            voice: voice.id,
            language: 'ru-RU',
            text: voice.demoText,
            style: '',
          }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error || 'Не удалось получить демо голоса.');
        }
        const blob = await res.blob();
        url = URL.createObjectURL(blob);
        cacheRef.current.set(cacheKey, url);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Ошибка при загрузке демо.');
        setLoadingId(null);
        return;
      } finally {
        setLoadingId(null);
      }
    }

    const audio = new Audio(url);
    audioRef.current = audio;
    setPlayingId(voice.id);
    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
        setPlayingId(null);
      }
    };
    audio.onerror = () => {
      setPlayingId(null);
    };
    await audio.play().catch(() => setPlayingId(null));
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#050505] px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1280px] space-y-6">
        {/* Header & controls */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-white">Каталог голосов</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              12 студийных голосов с разным регистром и характером подачи.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Поиск по имени или характеру"
                className="h-8 w-60 rounded-sm border border-white/15 bg-[#0C0C0C] pr-3 pl-8 text-xs text-white placeholder:text-[#68686E] focus:border-white focus:outline-none"
              />
            </div>

            <div className="flex items-center rounded-sm border border-white/12 bg-[#0C0C0C] p-0.5">
              {(
                [
                  { id: 'all', label: 'Все' },
                  { id: 'female', label: 'Женские' },
                  { id: 'male', label: 'Мужские' },
                ] as { id: GenderFilter; label: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setGenderFilter(item.id)}
                  className={`h-7 rounded-sm px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    genderFilter === item.id
                      ? 'bg-white text-black'
                      : 'text-[#A1A1AA] hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-sm border border-white/25 bg-[#121212] px-4 py-2.5 text-xs text-white">
            {errorMsg}
          </div>
        )}

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-sm border border-white/10 bg-[#0C0C0C] px-6 py-12 text-center">
            <p className="text-sm text-[#A1A1AA]">По заданному запросу голоса не найдены.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((voice) => {
              const isSelected = voice.id === selectedVoiceId;
              const isLoading = loadingId === voice.id;
              const isPlaying = playingId === voice.id;

              return (
                <article
                  key={voice.id}
                  className={`flex flex-col justify-between rounded-sm border bg-[#0C0C0C] p-5 transition-colors ${
                    isSelected ? 'border-white' : 'border-white/10 hover:border-white/28'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <h2 className="text-base font-semibold text-white">{voice.ruName}</h2>
                          <span className="font-mono text-[11px] text-[#71717A]">{voice.id}</span>
                        </div>
                        <p className="mt-0.5 text-xs text-[#A1A1AA]">
                          {voice.register}
                          <span className="mx-1.5 text-[#52525B]" aria-hidden="true">·</span>
                          {voice.gender === 'female' ? 'Женский' : 'Мужской'}
                        </p>
                      </div>
                      <SignatureBars bars={voice.bars} height={26} className="shrink-0" />
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-[#D4D4D8]">{voice.description}</p>

                    <p className="mt-2.5 text-[11px] text-[#71717A]">
                      {voice.tags.join(' · ')}
                    </p>

                    <div className="mt-4 space-y-2 border-t border-white/8 pt-3.5">
                      <ProfileBar label="Теплота" value={voice.warmth} />
                      <ProfileBar label="Яркость" value={voice.brightness} />
                      <ProfileBar label="Глубина" value={voice.depth} />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePreview(voice)}
                      disabled={isLoading}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-sm border border-white/15 bg-transparent px-3 text-xs font-medium text-white transition-colors hover:border-white/40 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                    >
                      {isLoading ? (
                        <span>Загрузка…</span>
                      ) : isPlaying ? (
                        <>
                          <Square className="h-3 w-3 fill-white" />
                          <span>Стоп</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 fill-white" />
                          <span>Прослушать</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onSelectVoice(voice.id)}
                      className={`inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-sm px-3 text-xs font-semibold transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer ${
                        isSelected
                          ? 'border border-white bg-[#181818] text-white'
                          : 'bg-white text-black'
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                      <span>{isSelected ? 'Выбран' : 'Выбрать'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
