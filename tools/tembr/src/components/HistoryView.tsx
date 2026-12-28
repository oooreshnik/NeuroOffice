import React, { useState } from 'react';
import { ArrowUpRight, Download, Play, Trash2 } from 'lucide-react';
import {
  exportTrackAudio,
  formatDateRu,
  formatFileSize,
  formatTimecode,
  sanitizeFilename,
  triggerBlobDownload,
} from '../lib/audio';
import type { HistoryEntry } from '../types';

interface HistoryViewProps {
  entries: HistoryEntry[];
  activeTrackId: string | null;
  onPlayEntry: (entry: HistoryEntry) => void;
  onRestoreToStudio: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onGoToStudio: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  entries,
  activeTrackId,
  onPlayEntry,
  onRestoreToStudio,
  onDeleteEntry,
  onClearAll,
  onGoToStudio,
}) => {
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleDownloadMp3 = async (entry: HistoryEntry) => {
    setExportingId(entry.id);
    try {
      const mp3Blob = await exportTrackAudio(entry.wavBlob, entry.mastering, {
        format: 'mp3',
        mastered: true,
        bitrate: 192,
      });
      triggerBlobDownload(mp3Blob, `${sanitizeFilename(entry.title)}.mp3`);
    } finally {
      setExportingId(null);
    }
  };

  const handleDownloadWav = (entry: HistoryEntry) => {
    triggerBlobDownload(entry.wavBlob, `${sanitizeFilename(entry.title)}.wav`);
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto bg-[#050505] px-4 py-6 md:px-8 md:py-8">
      <div className="mx-auto max-w-[1160px] space-y-6">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-[-0.02em] text-white">История</h1>
            <p className="mt-1 text-sm text-[#A1A1AA]">
              Локальное хранилище записей в браузере (до 40 последних WAV-файлов с параметрами мастеринга).
            </p>
          </div>

          {entries.length > 0 && (
            <div className="flex items-center gap-2">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onClearAll();
                      setConfirmClear(false);
                    }}
                    className="h-8 rounded-sm bg-white px-3 text-xs font-semibold text-black hover:opacity-90 cursor-pointer"
                  >
                    Подтвердить очистку
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="h-8 rounded-sm border border-white/15 px-3 text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
                  >
                    Отмена
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-sm border border-white/15 px-3 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/40 hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Очистить всё</span>
                </button>
              )}
            </div>
          )}
        </div>

        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-sm border border-white/10 bg-[#0C0C0C] px-6 py-20 text-center">
            <h2 className="text-base font-semibold text-white">История пока пуста</h2>
            <p className="mt-2 max-w-md text-sm text-[#A1A1AA]">
              Синтезируйте монолог в Студии или соберите сцену в разделе «Диалог» — записи автоматически сохранятся здесь вместе с настройками звука.
            </p>
            <button
              type="button"
              onClick={onGoToStudio}
              className="mt-6 h-9 rounded-sm bg-white px-5 text-xs font-semibold text-black transition-opacity hover:opacity-90 cursor-pointer"
            >
              Перейти в Студию
            </button>
          </div>
        ) : (
          <div className="divide-y divide-white/8 rounded-sm border border-white/10 bg-[#0C0C0C]">
            {entries.map((entry) => {
              const isActive = activeTrackId === entry.id;
              return (
                <div
                  key={entry.id}
                  className={`flex flex-col gap-3 px-4 py-4 transition-colors md:flex-row md:items-center md:justify-between md:px-5 ${
                    isActive ? 'bg-[#141414]' : 'hover:bg-[#111111]'
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="truncate text-sm font-semibold text-white">{entry.title}</span>
                      <span className="text-xs text-[#71717A]" aria-hidden="true">·</span>
                      <span className="text-xs text-[#A1A1AA]">{entry.speakerLabel}</span>
                    </div>
                    <p className="truncate text-xs text-[#A1A1AA]">{entry.preview}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-[11px] text-[#71717A] tabular-nums">
                      <span>{formatTimecode(entry.durationSec)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatFileSize(entry.sizeBytes)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatDateRu(entry.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onPlayEntry(entry)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-sm bg-white px-3 text-xs font-semibold text-black transition-opacity hover:opacity-90 whitespace-nowrap cursor-pointer"
                    >
                      <Play className="h-3 w-3 fill-black" />
                      <span>Слушать</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDownloadMp3(entry)}
                      disabled={exportingId === entry.id}
                      className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 px-2.5 font-mono text-[11px] text-white transition-colors hover:border-white/40 disabled:opacity-45 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>{exportingId === entry.id ? '…' : 'MP3'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadWav(entry)}
                      className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 px-2.5 font-mono text-[11px] text-white transition-colors hover:border-white/40 whitespace-nowrap cursor-pointer"
                    >
                      <Download className="h-3 w-3" />
                      <span>WAV</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onRestoreToStudio(entry)}
                      className="inline-flex h-8 items-center gap-1 rounded-sm border border-white/15 px-2.5 text-xs text-[#D4D4D8] transition-colors hover:border-white/40 hover:text-white whitespace-nowrap cursor-pointer"
                    >
                      <ArrowUpRight className="h-3.5 w-3.5" />
                      <span>В студию</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label={`Удалить запись ${entry.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-white/12 text-[#71717A] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
