import React, { useRef, useState } from 'react';
import { AlertCircle, SlidersHorizontal, X } from 'lucide-react';
import { getLanguageByCode, getVoiceById, QUICK_TAGS, SCENARIO_TEMPLATES } from '../data/catalog';
import type {
  CustomMasteringPreset,
  DeliverySettings,
  InspectorTabId,
  MasteringParams,
  ScenarioTemplate,
} from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { StudioInspector } from './StudioInspector';

interface StudioViewProps {
  text: string;
  onChangeText: (text: string) => void;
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
  onApplyTemplate: (template: ScenarioTemplate) => void;
  onOpenCatalog: () => void;
  onOpenTags: () => void;
  onSynthesize: () => void;
  onGenerateStyle: () => Promise<void>;
  isDesigningStyle: boolean;
  styleSummary: string;
  styleError: string;
  error: string;
  onDismissError: () => void;
  inspectorTab: InspectorTabId;
  onChangeInspectorTab: (tab: InspectorTabId) => void;
}

export const StudioView: React.FC<StudioViewProps> = ({
  text,
  onChangeText,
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
  onApplyTemplate,
  onOpenCatalog,
  onOpenTags,
  onSynthesize,
  onGenerateStyle,
  isDesigningStyle,
  styleSummary,
  styleError,
  error,
  onDismissError,
  inspectorTab,
  onChangeInspectorTab,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);

  const voice = getVoiceById(delivery.voice);
  const lang = getLanguageByCode(delivery.language);
  const charCount = text.length;
  const estSeconds = Math.max(0, Math.round(text.trim().length / 13.5));

  const insertTokenAtCursor = (token: string) => {
    const el = textareaRef.current;
    onChangeDelivery({ model: 'gemini-3.8-flash-tts' });
    if (!el) {
      const next = text ? `${text.trimEnd()} ${token} ` : `${token} `;
      onChangeText(next.slice(0, 8000));
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const before = text.slice(0, start);
    const after = text.slice(end);
    const needLeadSpace = before.length > 0 && !/\s$/.test(before);
    const needTrailSpace = after.length > 0 && !/^\s/.test(after);
    const insertion = `${needLeadSpace ? ' ' : ''}${token}${needTrailSpace ? ' ' : ''}`;
    const next = `${before}${insertion}${after}`.slice(0, 8000);
    onChangeText(next);
    const cursorPos = Math.min(next.length, start + insertion.length);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {/* Main center editor column */}
      <div className="flex min-w-0 flex-1 flex-col bg-transparent">
        {/* Editor toolbar */}
        <div className="flex min-h-[44px] shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-1.5 md:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {SCENARIO_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onApplyTemplate(tpl)}
                className="h-7 rounded-sm border border-white/12 bg-transparent px-2.5 text-xs font-medium text-[#D4D4D8] transition-colors hover:border-white/35 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tpl.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onChangeText(lang.sampleText)}
              className="h-7 rounded-sm border border-white/12 bg-transparent px-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/35 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              Пример языка
            </button>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs text-[#A1A1AA] sm:inline whitespace-nowrap">
              <span className="text-white">{voice.ruName}</span>
              <span className="mx-1.5 text-[#52525B]" aria-hidden="true">·</span>
              <span>{lang.label}</span>
            </span>

            <PWAInstallButton />

            <button
              type="button"
              onClick={() => setMobileInspectorOpen(true)}
              className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-white/15 px-2.5 text-xs font-medium text-white hover:border-white/40 lg:hidden whitespace-nowrap shrink-0 cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Настройки</span>
            </button>
          </div>
        </div>

        {/* Error strip (strict monochrome) */}
        {error && (
          <div
            className="flex shrink-0 items-center justify-between gap-3 border-b border-white/25 bg-[#121212] px-4 py-2.5 text-xs text-white md:px-6"
            role="alert"
          >
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="h-4 w-4 shrink-0 text-white" />
              <span className="leading-snug">{error}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              className="shrink-0 p-1 text-[#A1A1AA] hover:text-white cursor-pointer"
              aria-label="Скрыть ошибку"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Borderless text canvas */}
        <div className="flex min-h-0 flex-1 flex-col px-4 py-5 md:px-8 md:py-7">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => onChangeText(e.target.value.slice(0, 8000))}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                onSynthesize();
              }
            }}
            placeholder="Введите или вставьте текст для озвучивания… Запуск синтеза — Ctrl+Enter."
            className="min-h-0 w-full flex-1 resize-none border-0 bg-transparent text-[17px] leading-[1.7] font-normal text-white placeholder:text-[#52525B] focus:outline-none md:text-[19px]"
            spellCheck
            aria-label="Текст для озвучивания"
          />
        </div>

        {/* Bottom editor strip */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-white/10 px-4 py-2.5 md:px-6">
          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_TAGS.map((tag) => (
              <button
                key={tag.token}
                type="button"
                onClick={() => insertTokenAtCursor(tag.token)}
                className="h-7 rounded-sm border border-white/10 bg-[#0C0C0C] px-2 text-[11px] text-[#D4D4D8] transition-colors hover:border-white/35 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                {tag.label === tag.token ? (
                  <span className="font-mono">{tag.token}</span>
                ) : (
                  <>
                    <span>{tag.label}</span>
                    <span className="ml-1 font-mono text-[10px] text-[#71717A]">{tag.token}</span>
                  </>
                )}
              </button>
            ))}
            <button
              type="button"
              onClick={onOpenTags}
              className="ml-1 text-xs font-medium text-[#A1A1AA] underline-offset-4 transition-colors hover:text-white hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Все теги
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-[#71717A]">
            <span className="font-mono tabular-nums whitespace-nowrap">
              {charCount.toLocaleString('ru-RU')} / 8 000
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap">~{estSeconds} сек</span>
            {text.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => onChangeText('')}
                  className="text-[#A1A1AA] transition-colors hover:text-white whitespace-nowrap cursor-pointer"
                >
                  Очистить
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Desktop right inspector */}
      <div className="hidden lg:flex">
        <StudioInspector
          inspectorTab={inspectorTab}
          onChangeInspectorTab={onChangeInspectorTab}
          delivery={delivery}
          onChangeDelivery={onChangeDelivery}
          mastering={mastering}
          onChangeMastering={onChangeMastering}
          onResetMastering={onResetMastering}
          customPresets={customPresets}
          onSavePreset={onSavePreset}
          onApplyCustomPreset={onApplyCustomPreset}
          onOverwritePreset={onOverwritePreset}
          onRenamePreset={onRenamePreset}
          onDeletePreset={onDeletePreset}
          onOpenCatalog={onOpenCatalog}
          onGenerateStyle={onGenerateStyle}
          isDesigningStyle={isDesigningStyle}
          styleSummary={styleSummary}
          styleError={styleError}
        />
      </div>

      {/* Mobile slide-over inspector */}
      {mobileInspectorOpen && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-black/75 lg:hidden"
          onClick={() => setMobileInspectorOpen(false)}
        >
          <div
            className="h-full w-full max-w-[376px] shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <StudioInspector
              inspectorTab={inspectorTab}
              onChangeInspectorTab={onChangeInspectorTab}
              delivery={delivery}
              onChangeDelivery={onChangeDelivery}
              mastering={mastering}
              onChangeMastering={onChangeMastering}
              onResetMastering={onResetMastering}
              customPresets={customPresets}
              onSavePreset={onSavePreset}
              onApplyCustomPreset={onApplyCustomPreset}
              onOverwritePreset={onOverwritePreset}
              onRenamePreset={onRenamePreset}
              onDeletePreset={onDeletePreset}
              onOpenCatalog={onOpenCatalog}
              onGenerateStyle={onGenerateStyle}
              isDesigningStyle={isDesigningStyle}
              styleSummary={styleSummary}
              styleError={styleError}
              onCloseMobile={() => setMobileInspectorOpen(false)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
