import React, { useState } from 'react';
import { Check, Pencil, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import {
  BASE_MASTERING_PRESETS,
  DEFAULT_MASTERING,
  EMOTION_OPTIONS,
  getVoiceById,
  LANGUAGES,
  summarizeMastering,
  TEMPO_OPTIONS,
  TIMBRE_OPTIONS,
  VOICES,
} from '../data/catalog';
import type {
  CustomMasteringPreset,
  DeliverySettings,
  InspectorTabId,
  MasteringParams,
} from '../types';
import { EqCurve } from './EqCurve';
import { SignatureBars } from './SignatureBars';

interface StudioInspectorProps {
  inspectorTab: InspectorTabId;
  onChangeInspectorTab: (tab: InspectorTabId) => void;
  delivery: DeliverySettings;
  onChangeDelivery: (patch: Partial<DeliverySettings>) => void;
  mastering: MasteringParams;
  onChangeMastering: (patch: Partial<MasteringParams>) => void;
  onResetMastering: () => void;
  customPresets: CustomMasteringPreset[];
  onSavePreset: (name: string, includeDelivery: boolean) => void;
  onApplyCustomPreset: (preset: CustomMasteringPreset) => void;
  onOverwritePreset: (id: string) => void;
  onRenamePreset: (id: string, name: string) => void;
  onDeletePreset: (id: string) => void;
  onOpenCatalog: () => void;
  onGenerateStyle: () => Promise<void>;
  isDesigningStyle: boolean;
  styleSummary: string;
  styleError: string;
  onCloseMobile?: () => void;
}

interface SliderRowProps {
  label: string;
  hint?: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  hint,
  valueText,
  min,
  max,
  step,
  value,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-baseline justify-between gap-2 text-xs">
      <div className="min-w-0 truncate">
        <span className="text-[#E4E4E7]">{label}</span>
        {hint && <span className="ml-1.5 font-mono text-[10px] text-[#71717A] tabular-nums">{hint}</span>}
      </div>
      <span className="font-mono text-[11px] text-white tabular-nums shrink-0">{valueText}</span>
    </div>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-slider"
      aria-label={label}
    />
  </div>
);

function masteringMatches(a: MasteringParams, b: MasteringParams): boolean {
  return (
    Math.abs(a.lowGain - b.lowGain) < 0.05 &&
    Math.abs(a.midGain - b.midGain) < 0.05 &&
    Math.abs(a.highGain - b.highGain) < 0.05 &&
    Math.abs(a.warmth - b.warmth) < 0.5 &&
    Math.abs(a.compression - b.compression) < 0.5 &&
    Math.abs(a.room - b.room) < 0.5 &&
    Math.abs(a.speed - b.speed) < 0.005 &&
    Math.abs(a.pitch - b.pitch) < 0.05 &&
    Math.abs(a.outputGain - b.outputGain) < 0.05
  );
}

export const StudioInspector: React.FC<StudioInspectorProps> = ({
  inspectorTab,
  onChangeInspectorTab,
  delivery,
  onChangeDelivery,
  mastering,
  onChangeMastering,
  onResetMastering,
  customPresets,
  onSavePreset,
  onApplyCustomPreset,
  onOverwritePreset,
  onRenamePreset,
  onDeletePreset,
  onOpenCatalog,
  onGenerateStyle,
  isDesigningStyle,
  styleSummary,
  styleError,
  onCloseMobile,
}) => {
  const voice = getVoiceById(delivery.voice);
  const [showPresetForm, setShowPresetForm] = useState(false);
  const [presetName, setPresetName] = useState('');
  const [includeDelivery, setIncludeDelivery] = useState(false);
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleSubmitPreset = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = presetName.trim().slice(0, 40);
    if (!trimmed) return;
    onSavePreset(trimmed, includeDelivery);
    setPresetName('');
    setIncludeDelivery(false);
    setShowPresetForm(false);
  };

  const commitRename = (id: string) => {
    const trimmed = editingName.trim().slice(0, 40);
    if (trimmed) {
      onRenamePreset(id, trimmed);
    }
    setEditingPresetId(null);
    setEditingName('');
  };

  const isDefaultEq = masteringMatches(mastering, DEFAULT_MASTERING);

  return (
    <aside className="flex h-full w-full flex-col border-l border-white/10 bg-[#0C0C0C] lg:w-[376px] lg:shrink-0">
      {/* Inspector tabs */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/10 px-4">
        <div className="flex h-full items-center gap-5">
          <button
            type="button"
            onClick={() => onChangeInspectorTab('delivery')}
            className={`relative flex h-full items-center text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inspectorTab === 'delivery' ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Подача и голос
            {inspectorTab === 'delivery' && (
              <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-white" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onChangeInspectorTab('mastering')}
            className={`relative flex h-full items-center text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              inspectorTab === 'mastering' ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
            }`}
          >
            Тембр и EQ
            {inspectorTab === 'mastering' && (
              <span className="absolute right-0 bottom-0 left-0 h-[1.5px] bg-white" />
            )}
          </button>
        </div>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-sm border border-white/12 p-1 text-[#A1A1AA] hover:border-white/30 hover:text-white lg:hidden cursor-pointer"
            aria-label="Закрыть настройки"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Scrollable panel body */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {inspectorTab === 'delivery' ? (
          <div className="space-y-5">
            {/* Active voice card */}
            <section className="rounded-sm border border-white/12 bg-[#121212] p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <span className="text-sm font-semibold text-white">{voice.ruName}</span>
                    <span className="font-mono text-[11px] text-[#71717A]">{voice.id}</span>
                  </div>
                  <p className="mt-1 text-xs text-[#A1A1AA]">
                    {voice.register}
                    <span className="mx-1.5 text-[#52525B]" aria-hidden="true">·</span>
                    {voice.character}
                  </p>
                </div>
                <SignatureBars bars={voice.bars} height={24} className="shrink-0" />
              </div>

              <div className="mt-3 flex items-center gap-2">
                <select
                  value={delivery.voice}
                  onChange={(e) => onChangeDelivery({ voice: e.target.value })}
                  aria-label="Выбрать голос"
                  className="h-8 flex-1 rounded-sm border border-white/15 bg-[#080808] px-2.5 text-xs text-white focus:border-white focus:outline-none"
                >
                  {VOICES.map((v) => (
                    <option key={v.id} value={v.id} className="bg-[#0C0C0C] text-white">
                      {v.ruName} ({v.id}) · {v.gender === 'female' ? 'Ж' : 'М'}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onOpenCatalog}
                  className="h-8 rounded-sm border border-white/15 px-3 text-xs font-medium text-[#E4E4E7] transition-colors hover:border-white/40 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Каталог
                </button>
              </div>
            </section>

            {/* Model selector */}
            <section className="space-y-2">
              <div className="text-xs font-medium text-[#A1A1AA]">Модель синтеза</div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => onChangeDelivery({ model: 'gemini-3.8-flash-lite-tts' })}
                  className={`rounded-sm border px-3 py-2 text-left transition-colors cursor-pointer ${
                    delivery.model === 'gemini-3.8-flash-lite-tts'
                      ? 'border-white bg-white text-black'
                      : 'border-white/12 bg-[#121212] text-[#E4E4E7] hover:border-white/30'
                  }`}
                >
                  <div className="text-xs font-semibold leading-tight">Flash Lite</div>
                  <div
                    className={`mt-0.5 text-[10px] leading-tight ${
                      delivery.model === 'gemini-3.8-flash-lite-tts' ? 'text-black/70' : 'text-[#71717A]'
                    }`}
                  >
                    быстрый синтез
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeDelivery({ model: 'gemini-3.8-flash-tts' })}
                  className={`rounded-sm border px-3 py-2 text-left transition-colors cursor-pointer ${
                    delivery.model === 'gemini-3.8-flash-tts'
                      ? 'border-white bg-white text-black'
                      : 'border-white/12 bg-[#121212] text-[#E4E4E7] hover:border-white/30'
                  }`}
                >
                  <div className="text-xs font-semibold leading-tight">Flash Studio</div>
                  <div
                    className={`mt-0.5 text-[10px] leading-tight ${
                      delivery.model === 'gemini-3.8-flash-tts' ? 'text-black/70' : 'text-[#71717A]'
                    }`}
                  >
                    дизайн и теги
                  </div>
                </button>
              </div>
            </section>

            {/* Language selector */}
            <section className="space-y-1.5">
              <label htmlFor="studio-language" className="block text-xs font-medium text-[#A1A1AA]">
                Язык озвучивания
              </label>
              <select
                id="studio-language"
                value={delivery.language}
                onChange={(e) => onChangeDelivery({ language: e.target.value })}
                className="h-8 w-full rounded-sm border border-white/15 bg-[#121212] px-2.5 text-xs text-white focus:border-white focus:outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code} className="bg-[#0C0C0C] text-white">
                    {lang.label}
                  </option>
                ))}
              </select>
            </section>

            {/* Timbre */}
            <section className="space-y-2 border-t border-white/8 pt-4">
              <div className="text-xs font-medium text-[#A1A1AA]">Окраска тембра</div>
              <div className="flex flex-wrap gap-1.5">
                {TIMBRE_OPTIONS.map((opt) => {
                  const active = delivery.timbre === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeDelivery({ timbre: opt.id })}
                      className={`h-7 rounded-sm border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-white bg-white text-black'
                          : 'border-white/12 bg-transparent text-[#D4D4D8] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Emotion */}
            <section className="space-y-2 border-t border-white/8 pt-4">
              <div className="text-xs font-medium text-[#A1A1AA]">Интонация и эмоция</div>
              <div className="flex flex-wrap gap-1.5">
                {EMOTION_OPTIONS.map((opt) => {
                  const active = delivery.emotion === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeDelivery({ emotion: opt.id })}
                      className={`h-7 rounded-sm border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-white bg-white text-black'
                          : 'border-white/12 bg-transparent text-[#D4D4D8] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Tempo */}
            <section className="space-y-2 border-t border-white/8 pt-4">
              <div className="text-xs font-medium text-[#A1A1AA]">Темп речи</div>
              <div className="flex flex-wrap gap-1.5">
                {TEMPO_OPTIONS.map((opt) => {
                  const active = delivery.tempo === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeDelivery({ tempo: opt.id })}
                      className={`h-7 rounded-sm border px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'border-white bg-white text-black'
                          : 'border-white/12 bg-transparent text-[#D4D4D8] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Voice direction */}
            <section className="space-y-2.5 border-t border-white/8 pt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#A1A1AA]">Режиссура голоса</span>
                {delivery.customStyle.trim() && (
                  <button
                    type="button"
                    onClick={() => onChangeDelivery({ customStyle: '', styleIdea: '' })}
                    className="text-[11px] text-[#71717A] transition-colors hover:text-white cursor-pointer"
                  >
                    Очистить
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={delivery.styleIdea}
                  onChange={(e) => onChangeDelivery({ styleIdea: e.target.value })}
                  placeholder="Например: ночной эфир, тепло и не спеша"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && delivery.styleIdea.trim() && !isDesigningStyle) {
                      e.preventDefault();
                      void onGenerateStyle();
                    }
                  }}
                  className="h-8 min-w-0 flex-1 rounded-sm border border-white/15 bg-[#121212] px-2.5 text-xs text-white placeholder:text-[#68686E] focus:border-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void onGenerateStyle()}
                  disabled={isDesigningStyle || !delivery.styleIdea.trim()}
                  className="h-8 rounded-sm bg-white px-3 text-xs font-semibold text-black transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isDesigningStyle ? '…' : 'Создать'}
                </button>
              </div>

              {styleError && (
                <p className="rounded-sm border border-white/25 bg-[#121212] px-2.5 py-1.5 text-[11px] text-white">
                  {styleError}
                </p>
              )}

              {styleSummary && !styleError && (
                <p className="text-[11px] text-[#A1A1AA]">{styleSummary}</p>
              )}

              <textarea
                value={delivery.customStyle}
                onChange={(e) => onChangeDelivery({ customStyle: e.target.value })}
                rows={3}
                placeholder="Итоговая инструкция подачи (заполняется автоматически или вручную)…"
                className="w-full resize-none rounded-sm border border-white/12 bg-[#080808] p-2.5 font-mono text-[11px] leading-relaxed text-[#E4E4E7] placeholder:text-[#52525B] focus:border-white/40 focus:outline-none"
              />
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            {/* EQ Curve + reset */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#A1A1AA]">Частотная характеристика</span>
                <button
                  type="button"
                  onClick={onResetMastering}
                  disabled={isDefaultEq}
                  className="inline-flex items-center gap-1 text-[11px] text-[#A1A1AA] transition-colors hover:text-white disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Сбросить</span>
                </button>
              </div>
              <EqCurve params={mastering} />
            </section>

            {/* Presets */}
            <section className="space-y-3 border-t border-white/8 pt-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[#A1A1AA]">Пресеты звучания</span>
                <button
                  type="button"
                  onClick={() => setShowPresetForm((prev) => !prev)}
                  className="rounded-sm border border-white/15 px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:border-white/40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Сохранить текущий
                </button>
              </div>

              {showPresetForm && (
                <form
                  onSubmit={handleSubmitPreset}
                  className="space-y-2.5 rounded-sm border border-white/20 bg-[#121212] p-3"
                >
                  <input
                    type="text"
                    value={presetName}
                    onChange={(e) => setPresetName(e.target.value)}
                    maxLength={40}
                    placeholder="Название пресета"
                    autoFocus
                    className="h-8 w-full rounded-sm border border-white/15 bg-[#080808] px-2.5 text-xs text-white placeholder:text-[#68686E] focus:border-white focus:outline-none"
                  />
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#D4D4D8]">
                    <input
                      type="checkbox"
                      checked={includeDelivery}
                      onChange={(e) => setIncludeDelivery(e.target.checked)}
                      className="h-3.5 w-3.5 accent-white"
                    />
                    <span>Сохранить также тембр, эмоцию и темп речи</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="submit"
                      disabled={!presetName.trim()}
                      className="h-7 flex-1 rounded-sm bg-white text-[11px] font-semibold text-black hover:opacity-90 disabled:opacity-40 cursor-pointer"
                    >
                      Сохранить
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowPresetForm(false);
                        setPresetName('');
                      }}
                      className="h-7 rounded-sm border border-white/15 px-3 text-[11px] text-[#A1A1AA] hover:border-white/35 hover:text-white cursor-pointer"
                    >
                      Отмена
                    </button>
                  </div>
                </form>
              )}

              {customPresets.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] text-[#71717A]">Мои пресеты</div>
                  <div className="space-y-1.5">
                    {customPresets.map((preset) => {
                      const isActive = masteringMatches(mastering, preset.params);
                      const isEditing = editingPresetId === preset.id;

                      return (
                        <div
                          key={preset.id}
                          className={`group rounded-sm border px-2.5 py-2 transition-colors ${
                            isActive
                              ? 'border-white bg-[#161616]'
                              : 'border-white/10 bg-[#101010] hover:border-white/25'
                          }`}
                        >
                          {isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={editingName}
                                onChange={(e) => setEditingName(e.target.value)}
                                maxLength={40}
                                autoFocus
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') commitRename(preset.id);
                                  if (e.key === 'Escape') setEditingPresetId(null);
                                }}
                                className="h-7 min-w-0 flex-1 rounded-sm border border-white/30 bg-[#050505] px-2 text-xs text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => commitRename(preset.id)}
                                className="rounded-sm border border-white/15 p-1 text-white hover:border-white/40 cursor-pointer"
                                aria-label="Сохранить имя"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPresetId(null)}
                                className="rounded-sm border border-white/15 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
                                aria-label="Отменить"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onApplyCustomPreset(preset)}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                              >
                                <div className="truncate text-xs font-medium text-white">
                                  {preset.name}
                                </div>
                                <div className="mt-0.5 font-mono text-[10px] text-[#71717A] tabular-nums">
                                  {summarizeMastering(preset.params)}
                                  {preset.includeDelivery ? ' · + подача' : ''}
                                </div>
                              </button>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => onOverwritePreset(preset.id)}
                                  title="Перезаписать текущими настройками"
                                  aria-label={`Перезаписать пресет ${preset.name}`}
                                  className="rounded-sm p-1 text-[#71717A] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPresetId(preset.id);
                                    setEditingName(preset.name);
                                  }}
                                  title="Переименовать"
                                  aria-label={`Переименовать пресет ${preset.name}`}
                                  className="rounded-sm p-1 text-[#71717A] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeletePreset(preset.id)}
                                  title="Удалить"
                                  aria-label={`Удалить пресет ${preset.name}`}
                                  className="rounded-sm p-1 text-[#71717A] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-1.5">
                {BASE_MASTERING_PRESETS.map((preset) => {
                  const active = masteringMatches(mastering, preset.params);
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => onChangeMastering({ ...preset.params })}
                      className={`h-7 rounded-sm border px-2 text-[11px] font-medium transition-colors truncate cursor-pointer ${
                        active
                          ? 'border-white bg-white text-black'
                          : 'border-white/12 bg-transparent text-[#D4D4D8] hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* EQ bands */}
            <section className="space-y-3 border-t border-white/8 pt-4">
              <div className="text-xs font-medium text-[#A1A1AA]">Полосы эквалайзера</div>
              <SliderRow
                label="Низы / Бас"
                hint="140 Гц"
                valueText={`${mastering.lowGain > 0 ? '+' : ''}${mastering.lowGain.toFixed(1)} дБ`}
                min={-12}
                max={12}
                step={0.5}
                value={mastering.lowGain}
                onChange={(lowGain) => onChangeMastering({ lowGain })}
              />
              <SliderRow
                label="Середина / Присутствие"
                hint="1.8 кГц"
                valueText={`${mastering.midGain > 0 ? '+' : ''}${mastering.midGain.toFixed(1)} дБ`}
                min={-12}
                max={12}
                step={0.5}
                value={mastering.midGain}
                onChange={(midGain) => onChangeMastering({ midGain })}
              />
              <SliderRow
                label="Верха / Воздух"
                hint="6.5 кГц"
                valueText={`${mastering.highGain > 0 ? '+' : ''}${mastering.highGain.toFixed(1)} дБ`}
                min={-12}
                max={12}
                step={0.5}
                value={mastering.highGain}
                onChange={(highGain) => onChangeMastering({ highGain })}
              />
            </section>

            {/* Dynamics & color */}
            <section className="space-y-3 border-t border-white/8 pt-4">
              <div className="text-xs font-medium text-[#A1A1AA]">Динамика и окраска</div>
              <SliderRow
                label="Ламповая теплота"
                valueText={`${Math.round(mastering.warmth)}%`}
                min={0}
                max={100}
                step={1}
                value={mastering.warmth}
                onChange={(warmth) => onChangeMastering({ warmth })}
              />
              <SliderRow
                label="Компрессор"
                valueText={`${Math.round(mastering.compression)}%`}
                min={0}
                max={100}
                step={1}
                value={mastering.compression}
                onChange={(compression) => onChangeMastering({ compression })}
              />
              <SliderRow
                label="Пространство / комната"
                valueText={`${Math.round(mastering.room)}%`}
                min={0}
                max={100}
                step={1}
                value={mastering.room}
                onChange={(room) => onChangeMastering({ room })}
              />
            </section>

            {/* Speed, pitch, output */}
            <section className="space-y-3 border-t border-white/8 pt-4">
              <div className="text-xs font-medium text-[#A1A1AA]">Скорость, тон и уровень</div>
              <SliderRow
                label="Скорость"
                valueText={`${mastering.speed.toFixed(2)}×`}
                min={0.65}
                max={1.65}
                step={0.01}
                value={mastering.speed}
                onChange={(speed) => onChangeMastering({ speed })}
              />
              <SliderRow
                label="Смещение тона"
                valueText={`${mastering.pitch > 0 ? '+' : ''}${mastering.pitch.toFixed(1)} пт`}
                min={-6}
                max={6}
                step={0.5}
                value={mastering.pitch}
                onChange={(pitch) => onChangeMastering({ pitch })}
              />
              <SliderRow
                label="Выходной уровень"
                valueText={`${mastering.outputGain > 0 ? '+' : ''}${mastering.outputGain.toFixed(1)} дБ`}
                min={-12}
                max={6}
                step={0.5}
                value={mastering.outputGain}
                onChange={(outputGain) => onChangeMastering({ outputGain })}
              />
            </section>
          </div>
        )}
      </div>
    </aside>
  );
};
