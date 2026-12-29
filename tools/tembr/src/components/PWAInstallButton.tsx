import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex h-7 items-center gap-1.5 rounded-sm border border-white/15 bg-transparent px-2.5 text-xs font-medium text-[#A1A1AA] transition-colors hover:border-white/35 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
        title="Установить как приложение"
      >
        <Download className="h-3.5 w-3.5" />
        <span>Установить</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-sm border border-white/20 bg-[#0C0C0C] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="pwa-guide-title" className="text-base font-semibold text-white">
                  Установка приложения «Тембр»
                </h2>
                <p className="mt-1 text-xs text-[#A1A1AA]">
                  Отдельное окно без вкладок браузера и быстрый запуск с рабочего стола.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="rounded-sm border border-white/12 p-1.5 text-[#A1A1AA] transition-colors hover:border-white/35 hover:text-white cursor-pointer"
                aria-label="Закрыть"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 border-t border-white/10 pt-4 text-sm">
              <div>
                <p className="text-xs font-medium text-white">Windows (Chrome / Edge)</p>
                <ol className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#A1A1AA]">
                  <li>1. Нажмите значок установки справа в адресной строке браузера.</li>
                  <li>2. Или откройте меню ⋮ → «Сохранить и поделиться» → «Установить как приложение».</li>
                  <li>3. Подтвердите запуск — иконка появится в меню «Пуск» и на панели задач.</li>
                </ol>
              </div>

              <div className="border-t border-white/8 pt-4">
                <p className={`text-xs font-medium ${isIOS ? 'text-white' : 'text-white'}`}>
                  iPhone / iPad (Safari)
                </p>
                <ol className="mt-1.5 space-y-1 text-xs leading-relaxed text-[#A1A1AA]">
                  <li>1. Нажмите кнопку «Поделиться» в нижней панели Safari.</li>
                  <li>2. Прокрутите список и выберите «На экран «Домой»».</li>
                  <li>3. Нажмите «Добавить» в правом верхнем углу.</li>
                </ol>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 h-9 w-full rounded-sm bg-white text-xs font-semibold text-black transition-opacity hover:opacity-90 cursor-pointer"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
    </>
  );
};
