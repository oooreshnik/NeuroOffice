import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  Code2,
  Copy,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { getVoiceById, QUICK_TAGS, VOICES } from '../data/catalog';
import {
  buildAgentPromptForDialogue,
  DIALOGUE_JSON_EXAMPLE,
  exportDialogueToJson,
  parseDialogueInput,
} from '../lib/dialogueParser';
import type { DialogueLineItem, DialogueSpeakerItem } from '../types';

interface DialogueViewProps {
  speakers: DialogueSpeakerItem[];
  lines: DialogueLineItem[];
  onChangeSpeakers: (speakers: DialogueSpeakerItem[]) => void;
  onChangeLines: (lines: DialogueLineItem[]) => void;
  onSynthesizeDialogue: () => void;
  isSynthesizing: boolean;
  error: string;
  onDismissError: () => void;
}

export const DialogueView: React.FC<DialogueViewProps> = ({
  speakers,
  lines,
  onChangeSpeakers,
  onChangeLines,
  onSynthesizeDialogue,
  isSynthesizing,
  error,
  onDismissError,
}) => {
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'append'>('replace');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedCurrent, setCopiedCurrent] = useState(false);

  const totalChars = lines.reduce((sum, l) => sum + l.text.length, 0);

  const parsedPreview = useMemo(
    () => (importOpen ? parseDialogueInput(importText) : null),
    [importOpen, importText],
  );

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(buildAgentPromptForDialogue());
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
    setCopiedPrompt(true);
    setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const handleCopyCurrentJson = async () => {
    try {
      await navigator.clipboard.writeText(exportDialogueToJson(speakers, lines));
    } catch {
      // Ignore
    }
    setCopiedCurrent(true);
    setTimeout(() => setCopiedCurrent(false), 1800);
  };

  const handleApplyImport = () => {
    if (!parsedPreview || parsedPreview.error || parsedPreview.lines.length === 0) return;

    if (importMode === 'replace') {
      onChangeSpeakers(parsedPreview.speakers);
      onChangeLines(parsedPreview.lines);
    } else {
      const mergedSpeakers = [...speakers];
      const speakerByKey = new Map(
        mergedSpeakers.map((s) => [s.speaker.trim().toLowerCase(), s]),
      );
      const idRemap = new Map<string, string>();

      for (const incoming of parsedPreview.speakers) {
        const key = incoming.speaker.trim().toLowerCase();
        const existing = speakerByKey.get(key);
        if (existing) {
          idRemap.set(incoming.id, existing.id);
        } else if (mergedSpeakers.length < 4) {
          mergedSpeakers.push(incoming);
          speakerByKey.set(key, incoming);
          idRemap.set(incoming.id, incoming.id);
        } else if (mergedSpeakers[0]) {
          idRemap.set(incoming.id, mergedSpeakers[0].id);
        }
      }

      const appendedLines = parsedPreview.lines.map((l) => ({
        ...l,
        speakerId: idRemap.get(l.speakerId) ?? mergedSpeakers[0]?.id ?? l.speakerId,
      }));

      onChangeSpeakers(mergedSpeakers);
      onChangeLines([...lines, ...appendedLines].slice(0, 60));
    }

    onDismissError();
    setImportOpen(false);
    setImportText('');
  };

  const handleAddSpeaker = () => {
    if (speakers.length >= 4) return;
    const usedVoices = new Set(speakers.map((s) => s.voice));
    const nextVoice = VOICES.find((v) => !usedVoices.has(v.id)) ?? VOICES[speakers.length % VOICES.length];
    const nextName = `Участник ${speakers.length + 1}`;
    onChangeSpeakers([
      ...speakers,
      {
        id: `sp-${Date.now()}`,
        speaker: nextName,
        voice: nextVoice.id,
        defaultStyle: '',
      },
    ]);
  };

  const handleUpdateSpeaker = (id: string, patch: Partial<DialogueSpeakerItem>) => {
    onChangeSpeakers(speakers.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  const handleRemoveSpeaker = (id: string) => {
    if (speakers.length <= 1) return;
    const remaining = speakers.filter((s) => s.id !== id);
    const fallbackId = remaining[0].id;
    onChangeSpeakers(remaining);
    onChangeLines(lines.map((l) => (l.speakerId === id ? { ...l, speakerId: fallbackId } : l)));
  };

  const handleAddLine = () => {
    if (lines.length >= 60) return;
    const lastLine = lines[lines.length - 1];
    let nextSpeakerId = speakers[0]?.id ?? '';
    if (lastLine && speakers.length > 1) {
      const idx = speakers.findIndex((s) => s.id === lastLine.speakerId);
      nextSpeakerId = speakers[(idx + 1) % speakers.length].id;
    }
    onChangeLines([
      ...lines,
      {
        id: `ln-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speakerId: nextSpeakerId,
        text: '',
        style: '',
      },
    ]);
  };

  const handleUpdateLine = (id: string, patch: Partial<DialogueLineItem>) => {
    onChangeLines(lines.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };

  const handleMoveLine = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= lines.length) return;
    const copy = [...lines];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChangeLines(copy);
  };

  const handleDeleteLine = (id: string) => {
    if (lines.length <= 1) return;
    onChangeLines(lines.filter((l) => l.id !== id));
  };

  const appendTagToLine = (line: DialogueLineItem, token: string) => {
    const trimmed = line.text.trimEnd();
    const next = trimmed ? `${trimmed} ${token} ` : `${token} `;
    handleUpdateLine(line.id, { text: next.slice(0, 2000) });
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#050505] px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1040px] space-y-7">
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-white">Диалог</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Многоголосый сценарий от 2 до 4 участников с живыми реакциями и импортом кода от агента.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`mr-1 font-mono text-xs tabular-nums ${totalChars > 10000 ? 'text-white font-semibold' : 'text-[#71717A]'}`}>
              {totalChars.toLocaleString('ru-RU')} / 10 000
            </span>
            <button
              type="button"
              onClick={() => void handleCopyCurrentJson()}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-white/15 px-3 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-white/40 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              title="Скопировать текущий сценарий как JSON"
            >
              {copiedCurrent ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedCurrent ? 'Скопировано' : 'Копия JSON'}</span>
            </button>
            <button
              type="button"
              onClick={() => setImportOpen(true)}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-white/25 bg-[#0C0C0C] px-3.5 text-xs font-medium text-white transition-colors hover:border-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>Импорт кода</span>
            </button>
            <button
              type="button"
              onClick={onSynthesizeDialogue}
              disabled={isSynthesizing || totalChars === 0 || totalChars > 10000}
              className="inline-flex h-9 items-center justify-center gap-2 rounded-sm bg-white px-4 text-xs font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isSynthesizing ? 'Синтез диалога…' : 'Озвучить диалог'}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-sm border border-white/25 bg-[#121212] px-4 py-2.5 text-xs text-white">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
              aria-label="Скрыть ошибку"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Speakers block */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-white">Участники ({speakers.length} из 4)</h2>
            <button
              type="button"
              onClick={handleAddSpeaker}
              disabled={speakers.length >= 4}
              className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-white/15 px-3 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-white/40 hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Добавить участника</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {speakers.map((sp) => (
              <div
                key={sp.id}
                className="space-y-2.5 rounded-sm border border-white/12 bg-[#0C0C0C] p-4"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={sp.speaker}
                    onChange={(e) => handleUpdateSpeaker(sp.id, { speaker: e.target.value })}
                    maxLength={32}
                    placeholder="Имя спикера"
                    aria-label="Имя участника"
                    className="h-8 min-w-0 flex-1 rounded-sm border border-white/15 bg-[#121212] px-2.5 text-xs font-medium text-white focus:border-white focus:outline-none"
                  />
                  <select
                    value={sp.voice}
                    onChange={(e) => handleUpdateSpeaker(sp.id, { voice: e.target.value })}
                    aria-label={`Голос для ${sp.speaker}`}
                    className="h-8 w-40 rounded-sm border border-white/15 bg-[#121212] px-2 text-xs text-white focus:border-white focus:outline-none"
                  >
                    {VOICES.map((v) => (
                      <option key={v.id} value={v.id} className="bg-[#0C0C0C] text-white">
                        {v.ruName} ({v.id})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleRemoveSpeaker(sp.id)}
                    disabled={speakers.length <= 1}
                    aria-label="Удалить участника"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-sm border border-white/12 text-[#71717A] transition-colors hover:border-white/35 hover:text-white disabled:opacity-25 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <input
                  type="text"
                  value={sp.defaultStyle}
                  onChange={(e) => handleUpdateSpeaker(sp.id, { defaultStyle: e.target.value })}
                  placeholder="Манера речи по умолчанию (напр. warm curious podcast host)"
                  aria-label="Манера речи по умолчанию"
                  className="h-8 w-full rounded-sm border border-white/10 bg-[#080808] px-2.5 text-[11px] text-[#D4D4D8] placeholder:text-[#52525B] focus:border-white/35 focus:outline-none"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Lines block */}
        <section className="space-y-3 border-t border-white/10 pt-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium text-white">Реплики сценария ({lines.length})</h2>
            <button
              type="button"
              onClick={handleAddLine}
              disabled={lines.length >= 60}
              className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-white/15 px-3 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-white/40 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Добавить реплику</span>
            </button>
          </div>

          <div className="space-y-3">
            {lines.map((line, index) => {
              const activeSpeaker = speakers.find((s) => s.id === line.speakerId) ?? speakers[0];
              const voice = activeSpeaker ? getVoiceById(activeSpeaker.voice) : null;

              return (
                <div
                  key={line.id}
                  className="rounded-sm border border-white/12 bg-[#0C0C0C] p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-[#71717A] tabular-nums w-6">
                      {String(index + 1).padStart(2, '0')}
                    </span>

                    <select
                      value={line.speakerId}
                      onChange={(e) => handleUpdateLine(line.id, { speakerId: e.target.value })}
                      aria-label="Спикер реплики"
                      className="h-8 rounded-sm border border-white/15 bg-[#121212] px-2.5 text-xs font-medium text-white focus:border-white focus:outline-none"
                    >
                      {speakers.map((s) => (
                        <option key={s.id} value={s.id} className="bg-[#0C0C0C] text-white">
                          {s.speaker}
                        </option>
                      ))}
                    </select>

                    {voice && (
                      <span className="text-[11px] text-[#71717A]">{voice.ruName}</span>
                    )}

                    <input
                      type="text"
                      value={line.style}
                      onChange={(e) => handleUpdateLine(line.id, { style: e.target.value })}
                      placeholder="Эмоция для этой реплики (необязательно)"
                      aria-label="Эмоция для реплики"
                      className="h-8 min-w-[200px] flex-1 rounded-sm border border-white/10 bg-[#080808] px-2.5 text-[11px] text-[#D4D4D8] placeholder:text-[#52525B] focus:border-white/35 focus:outline-none"
                    />

                    <div className="ml-auto flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleMoveLine(index, -1)}
                        disabled={index === 0}
                        aria-label="Переместить выше"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-white/10 text-[#A1A1AA] hover:border-white/35 hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveLine(index, 1)}
                        disabled={index === lines.length - 1}
                        aria-label="Переместить ниже"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-white/10 text-[#A1A1AA] hover:border-white/35 hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteLine(line.id)}
                        disabled={lines.length <= 1}
                        aria-label="Удалить реплику"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-sm border border-white/10 text-[#71717A] hover:border-white/35 hover:text-white disabled:opacity-25 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={line.text}
                    onChange={(e) => handleUpdateLine(line.id, { text: e.target.value.slice(0, 2000) })}
                    rows={2}
                    placeholder="Текст реплики… Поддерживаются <laugh>, <breath>, |да|, |угу|"
                    className="mt-3 w-full resize-y rounded-sm border border-white/10 bg-[#080808] p-2.5 text-sm leading-relaxed text-white placeholder:text-[#52525B] focus:border-white/35 focus:outline-none"
                  />

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      {QUICK_TAGS.map((tag) => (
                        <button
                          key={tag.token}
                          type="button"
                          onClick={() => appendTagToLine(line, tag.token)}
                          className="h-6 rounded-sm border border-white/10 px-2 font-mono text-[10px] text-[#A1A1AA] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
                        >
                          {tag.token}
                        </button>
                      ))}
                    </div>
                    <span className="font-mono text-[10px] text-[#71717A] tabular-nums">
                      {line.text.length} / 2 000
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleAddLine}
              disabled={lines.length >= 60}
              className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-sm border border-dashed border-white/20 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/45 hover:text-white disabled:opacity-35 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Новая реплика</span>
            </button>
          </div>
        </section>
      </div>

      {importOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dialogue-import-title"
          onClick={() => setImportOpen(false)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-sm border border-white/20 bg-[#0C0C0C]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/10 px-5 py-4">
              <div>
                <h2 id="dialogue-import-title" className="text-base font-semibold text-white">
                  Импорт диалога из кода
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Вставьте JSON (включая блок <code className="font-mono text-white">```json```</code>) или сценарий вида{' '}
                  <code className="font-mono text-white">Имя: реплика</code>. Участники, голоса и эмоции заполнятся автоматически.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                aria-label="Закрыть импорт"
                className="rounded-sm border border-white/12 p-1.5 text-[#A1A1AA] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal body */}
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-white/20 bg-[#121212] px-3 text-xs font-medium text-white transition-colors hover:border-white cursor-pointer"
                  >
                    {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedPrompt ? 'Промпт скопирован' : 'Промпт для агента'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportText(DIALOGUE_JSON_EXAMPLE)}
                    className="h-8 rounded-sm border border-white/12 px-3 text-xs text-[#D4D4D8] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
                  >
                    Пример JSON
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setImportText(
                        'Анна (тёпло, бодро): Привет! <breath> Сегодня говорим о хорошем звуке.\nМаксим (спокойно, с улыбкой): |да|, самое важное здесь — не перегрузить голос.\nАнна: Полностью согласна <chuckle> — давай послушаем разницу.',
                      )
                    }
                    className="h-8 rounded-sm border border-white/12 px-3 text-xs text-[#D4D4D8] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
                  >
                    Пример текста
                  </button>
                  {importText && (
                    <button
                      type="button"
                      onClick={() => setImportText('')}
                      className="h-8 px-2 text-xs text-[#71717A] transition-colors hover:text-white cursor-pointer"
                    >
                      Очистить
                    </button>
                  )}
                </div>

                <div className="flex items-center rounded-sm border border-white/12 bg-[#080808] p-0.5">
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`h-7 rounded-sm px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      importMode === 'replace' ? 'bg-white text-black' : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Заменить
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('append')}
                    className={`h-7 rounded-sm px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      importMode === 'append' ? 'bg-white text-black' : 'text-[#A1A1AA] hover:text-white'
                    }`}
                  >
                    Добавить в конец
                  </button>
                </div>
              </div>

              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                rows={10}
                autoFocus
                placeholder={'{\n  "speakers": [{ "speaker": "Анна", "voice": "Kore" }],\n  "lines": [{ "speaker": "Анна", "text": "Привет! <breath>", "style": "warm intro" }]\n}'}
                className="w-full resize-y rounded-sm border border-white/15 bg-[#050505] p-3 font-mono text-xs leading-relaxed text-white placeholder:text-[#52525B] focus:border-white focus:outline-none"
                spellCheck={false}
              />

              {/* Live parse preview */}
              {parsedPreview && importText.trim().length > 0 && (
                <div className="space-y-3 rounded-sm border border-white/12 bg-[#121212] p-3.5">
                  {parsedPreview.error ? (
                    <div className="flex items-center gap-2 text-xs text-white">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{parsedPreview.error}</span>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-white">
                          Распознано · {parsedPreview.format === 'json' ? 'JSON' : 'Сценарий'}
                        </span>
                        <span className="font-mono text-[11px] text-[#A1A1AA] tabular-nums">
                          {parsedPreview.speakers.length} уч. · {parsedPreview.lines.length} реплик ·{' '}
                          {parsedPreview.totalChars.toLocaleString('ru-RU')} симв.
                        </span>
                      </div>

                      {parsedPreview.warnings.length > 0 && (
                        <div className="space-y-1 border-t border-white/10 pt-2 text-[11px] text-[#D4D4D8]">
                          {parsedPreview.warnings.map((w, i) => (
                            <p key={i}>{w}</p>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap gap-x-3 gap-y-1 border-t border-white/10 pt-2.5 text-xs text-[#A1A1AA]">
                        {parsedPreview.speakers.map((s) => {
                          const v = getVoiceById(s.voice);
                          return (
                            <span key={s.id} className="whitespace-nowrap">
                              <span className="font-medium text-white">{s.speaker}</span>
                              <span className="mx-1 text-[#52525B]">·</span>
                              <span className="font-mono text-[11px]">{v.ruName} ({v.id})</span>
                            </span>
                          );
                        })}
                      </div>

                      <div className="max-h-40 space-y-1.5 overflow-y-auto border-t border-white/10 pt-2.5">
                        {parsedPreview.lines.slice(0, 6).map((l, idx) => {
                          const sp = parsedPreview.speakers.find((s) => s.id === l.speakerId);
                          return (
                            <div key={l.id} className="flex items-baseline gap-2 text-xs">
                              <span className="w-5 shrink-0 font-mono text-[10px] text-[#71717A] tabular-nums">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              <span className="shrink-0 font-medium text-white">{sp?.speaker}:</span>
                              <span className="min-w-0 truncate text-[#D4D4D8]">{l.text}</span>
                            </div>
                          );
                        })}
                        {parsedPreview.lines.length > 6 && (
                          <div className="pl-7 font-mono text-[10px] text-[#71717A]">
                            … и ещё {parsedPreview.lines.length - 6} реплик
                          </div>
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Modal footer */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-white/10 px-5 py-3">
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="h-9 rounded-sm border border-white/15 px-4 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
              >
                Отмена
              </button>
              <button
                type="button"
                onClick={handleApplyImport}
                disabled={!parsedPreview || Boolean(parsedPreview.error) || parsedPreview.lines.length === 0}
                className="h-9 rounded-sm bg-white px-5 text-xs font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
              >
                Применить в диалог
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
